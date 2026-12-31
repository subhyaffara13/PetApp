import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { IMasterOrder } from '../delivery.types';
import { DeliveryGateway } from '../delivery.gateway';

export interface OrderTimeoutJobData {
  masterOrderId: string;
  subOrderId: string;
  storeId: string;
  isEmergency: boolean;
}

const SWEEP_INTERVAL_MS = 15_000;

@Injectable()
export class OrderTimeoutWorkerService
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger('OrderTimeoutWorker');
  private fallbackTimers = new Map<string, NodeJS.Timeout>();
  private sweepInterval: NodeJS.Timeout | null = null;

  constructor(
    @InjectModel('MasterOrder')
    private readonly masterOrderModel: Model<IMasterOrder>,
    private readonly deliveryGateway: DeliveryGateway,
  ) {}

  onModuleInit() {
    this.logger.log(
      'Persistent SLA Order Timeout Worker initialized (MongoDB deadline sweep + local fast timers).',
    );
    // Recover any expired SLA deadlines from prior container lifecycle on boot
    void this.sweepExpiredDeadlines();
    this.sweepInterval = setInterval(() => {
      void this.sweepExpiredDeadlines();
    }, SWEEP_INTERVAL_MS);
    this.sweepInterval.unref?.();
  }

  onModuleDestroy() {
    if (this.sweepInterval) {
      clearInterval(this.sweepInterval);
      this.sweepInterval = null;
    }
    for (const timer of this.fallbackTimers.values()) {
      clearTimeout(timer);
    }
    this.fallbackTimers.clear();
  }

  /**
   * Schedule SLA check when an order is created.
   * Persistence is guaranteed by `acceptanceDeadlineAt` stored on the sub-order in MongoDB;
   * this local timer provides immediate firing when the same instance remains up.
   */
  async scheduleOrderAcceptanceTimeout(
    data: OrderTimeoutJobData,
    delayMs?: number,
  ) {
    const effectiveDelay = delayMs ?? (data.isEmergency ? 180000 : 300000);
    const key = `timeout-${data.subOrderId}`;

    const existing = this.fallbackTimers.get(key);
    if (existing) clearTimeout(existing);

    const timer = setTimeout(() => {
      void this.executeTimeoutCheck(data);
      this.fallbackTimers.delete(key);
    }, effectiveDelay);
    timer.unref?.();

    this.fallbackTimers.set(key, timer);
    this.logger.log(
      `[SLA Worker] Scheduled timeout check for sub-order ${data.subOrderId} in ${effectiveDelay / 1000}s`,
    );
  }

  /**
   * Cancel local fast timer if store accepted/handled the order in time.
   */
  cancelTimeout(subOrderId: string) {
    const key = `timeout-${subOrderId}`;
    const timer = this.fallbackTimers.get(key);
    if (timer) {
      clearTimeout(timer);
      this.fallbackTimers.delete(key);
      this.logger.log(
        `[SLA Worker] Timeout cleared for accepted sub-order ${subOrderId}`,
      );
    }
  }

  /**
   * Sweeps MongoDB for any awaiting_store_acceptance sub-orders whose persisted
   * acceptanceDeadlineAt has passed (survives Cloud Run restarts and multi-instance scaling).
   */
  async sweepExpiredDeadlines(now: Date = new Date()): Promise<number> {
    let processed = 0;
    try {
      const overdueOrders = await this.masterOrderModel
        .find({
          storeOrders: {
            $elemMatch: {
              status: 'awaiting_store_acceptance',
              acceptanceDeadlineAt: { $lte: now },
            },
          },
        })
        .exec();

      for (const masterOrder of overdueOrders) {
        for (const sub of masterOrder.storeOrders) {
          if (
            sub.status === 'awaiting_store_acceptance' &&
            sub.acceptanceDeadlineAt &&
            new Date(sub.acceptanceDeadlineAt).getTime() <= now.getTime()
          ) {
            const updated = await this.executeTimeoutCheck({
              masterOrderId: masterOrder._id.toString(),
              subOrderId: sub._id.toString(),
              storeId: sub.storeId.toString(),
              isEmergency: (sub.items || []).some((i) => i.isEmergencyItem),
            });
            if (updated) processed += 1;
          }
        }
      }
    } catch (err: any) {
      this.logger.warn(`SLA deadline sweep warning: ${err?.message}`);
    }
    return processed;
  }

  /**
   * Atomically transitions a sub-order to cancelled iff it is still awaiting_store_acceptance.
   * Returns true only on the instance that won the atomic transition.
   */
  async executeTimeoutCheck(data: OrderTimeoutJobData): Promise<boolean> {
    const { masterOrderId, subOrderId, storeId, isEmergency } = data;
    const subObjectId = new Types.ObjectId(subOrderId);

    const result = await this.masterOrderModel.updateOne(
      {
        _id: masterOrderId,
        storeOrders: {
          $elemMatch: {
            _id: subObjectId,
            status: 'awaiting_store_acceptance',
          },
        },
      },
      {
        $set: {
          'storeOrders.$[elem].status': 'cancelled',
          'storeOrders.$[elem].cancellationReason': 'STORE_ACCEPTANCE_TIMEOUT',
          'storeOrders.$[elem].updatedAt': new Date(),
        },
      },
      {
        arrayFilters: [
          {
            'elem._id': subObjectId,
            'elem.status': 'awaiting_store_acceptance',
          },
        ],
      },
    );

    if (!result || result.modifiedCount === 0) {
      return false;
    }

    this.deliveryGateway.server
      ?.to(`store:${storeId}`)
      .emit('ORDER_TIMED_OUT', { masterOrderId, subOrderId });
    this.deliveryGateway.server
      ?.to(`order:${masterOrderId}`)
      .emit('SUB_ORDER_STATUS_CHANGED', {
        subOrderId,
        status: 'cancelled',
        reason: isEmergency
          ? 'Store did not respond to emergency request in time. Rerouting options available.'
          : 'Store did not accept the order in time.',
      });

    this.logger.warn(
      `[SLA Worker] Sub-order ${subOrderId} auto-cancelled due to merchant SLA timeout.`,
    );
    return true;
  }
}
