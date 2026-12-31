jest.mock('@nestjs/jwt', () => ({
  JwtService: class MockJwtService {},
}));

import { Types } from 'mongoose';
import { OrderTimeoutWorkerService } from './order-timeout.worker';

describe('OrderTimeoutWorkerService', () => {
  it('sweeps overdue sub-orders from MongoDB and atomically cancels once', async () => {
    const subOrderId = new Types.ObjectId();
    const storeId = new Types.ObjectId();
    const masterOrderId = new Types.ObjectId();

    const mockMasterOrderModel: any = {
      find: jest.fn().mockReturnValue({
        exec: jest.fn().mockResolvedValue([
          {
            _id: masterOrderId,
            storeOrders: [
              {
                _id: subOrderId,
                storeId,
                status: 'awaiting_store_acceptance',
                acceptanceDeadlineAt: new Date(Date.now() - 5000),
                items: [{ isEmergencyItem: true }],
              },
            ],
          },
        ]),
      }),
      updateOne: jest
        .fn()
        .mockResolvedValueOnce({ modifiedCount: 1 })
        .mockResolvedValueOnce({ modifiedCount: 0 }),
    };

    const emit = jest.fn();
    const mockDeliveryGateway: any = {
      server: {
        to: jest.fn().mockReturnValue({ emit }),
      },
    };

    const worker = new OrderTimeoutWorkerService(
      mockMasterOrderModel,
      mockDeliveryGateway,
    );

    const count = await worker.sweepExpiredDeadlines();
    expect(count).toBe(1);
    expect(emit).toHaveBeenCalledTimes(2);

    // Second concurrent/duplicate execution sees modifiedCount: 0 and does not emit
    const duplicate = await worker.executeTimeoutCheck({
      masterOrderId: masterOrderId.toString(),
      subOrderId: subOrderId.toString(),
      storeId: storeId.toString(),
      isEmergency: true,
    });
    expect(duplicate).toBe(false);
    expect(emit).toHaveBeenCalledTimes(2);
  });
});
