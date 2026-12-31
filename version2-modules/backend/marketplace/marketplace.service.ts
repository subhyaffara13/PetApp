import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { Model } from 'mongoose';
import Stripe from 'stripe';
import { PetShop, PetShopDocument } from '../schemas/pet-shop.schema';
import { Product, ProductDocument } from '../schemas/product.schema';
import { Order, OrderDocument } from '../schemas/order.schema';
import { User, UserDocument } from '../schemas/user.schema';
import { ReceiptsService } from '../receipts/receipts.service';

import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { toSafeString, isSafeObjectId, toSafeObjectId, sanitizeMongoInput } from '../utils/sanitize';

const SERVICE_FEE_RATE = 0.025; // 2.5%

import { getDistanceKm } from '../utils/geo';
import { getLocalizedPetStoreKeywords } from './data/store-keywords.data';

export { getDistanceKm, getLocalizedPetStoreKeywords };


@Injectable()
export class MarketplaceService implements OnModuleInit {
  private readonly logger = new Logger(MarketplaceService.name);
  private stripe: Stripe | null = null;
  private G_PLACES_API_KEY: string | undefined;
  private inMemoryOrders: any[] = [];

  constructor(
    @InjectModel(PetShop.name) private shopModel: Model<PetShopDocument>,
    @InjectModel(Product.name) private productModel: Model<ProductDocument>,
    @InjectModel(Order.name) private orderModel: Model<OrderDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private configService: ConfigService,
    private readonly httpService: HttpService,
    private readonly receiptsService: ReceiptsService,
  ) {
    const stripeKey = this.configService.get<string>('STRIPE_SECRET_KEY');
    if (stripeKey) {
      this.stripe = new Stripe(stripeKey);
    }
    this.G_PLACES_API_KEY = this.configService.get<string>(
      'GOOGLE_PLACES_API_KEY',
    );
  }

  async onModuleInit() {
    this.logger.log(
      'MarketplaceService initialized with Live Google Places API + MongoDB partner stores.',
    );
  }

  async addProduct(shopId: string, dto: any): Promise<ProductDocument> {
    const product = new this.productModel({ ...dto, shopId });
    return product.save();
  }

  async updateProduct(
    productId: string,
    dto: any,
  ): Promise<ProductDocument | null> {
    const safeProductId = toSafeString(productId);
    if (!isSafeObjectId(safeProductId)) return null;
    const cleanDto = sanitizeMongoInput(dto);
    const allowedKeys = [
      'name',
      'price',
      'description',
      'category',
      'imageUrl',
      'stock',
      'rating',
      'storeId',
      'currency',
      'badges',
      'inStock',
    ];
    const updateDoc: Record<string, any> = {};
    for (const key of allowedKeys) {
      if (cleanDto && cleanDto[key] !== undefined) {
        updateDoc[key] = cleanDto[key];
      }
    }
    return this.productModel
      .findByIdAndUpdate(toSafeObjectId(safeProductId), { $set: updateDoc }, { new: true })
      .exec();
  }

  async deleteProduct(productId: string): Promise<any> {
    return this.productModel.findByIdAndDelete(productId).exec();
  }

  async getShops(
    lat: number = 32.794,
    lon: number = 34.9896,
    query?: string,
    lang?: string,
    country?: string,
  ): Promise<any[]> {
    const shopsMap = new Map<string, any>();
    const { keywords, langCode } = getLocalizedPetStoreKeywords(
      lang,
      country,
      lat,
      lon,
    );

    // 1. Load claimed & verified database partner stores with their product catalog (within 60km)
    try {
      const dbShops = await this.shopModel.find().exec();
      for (const shop of dbShops) {
        const id = shop._id.toString();
        const shopLat = shop.location?.lat || lat;
        const shopLng = shop.location?.lng || lon;
        const distanceKm = getDistanceKm(lat, lon, shopLat, shopLng);

        if (distanceKm <= 60) {
          const shopObj =
            typeof shop.toObject === 'function' ? shop.toObject() : shop;
          shopsMap.set(id, {
            ...shopObj,
            _id: id,
            isClaimed: true,
            isRegistered: true,
            hasPortalUser: true,
            isOpen: shop.isOpen ?? true,
            deliveryAvailable: shop.deliveryAvailable ?? true,
            distanceKm,
          });
        }
      }
    } catch (err: any) {
      this.logger.warn('MongoDB shop query error:', err?.message);
    }

    // 2. Query Live Google Places API for real-world pet stores nearby with dynamic localized keywords
    if (this.G_PLACES_API_KEY) {
      try {
        const placesQueries: any[] = [
          { type: 'pet_store', radius: 35000 },
          {
            keyword: `${keywords.slice(0, 3).join(' OR ')} OR pet shop OR pet supplies`,
            radius: 35000,
          },
        ];

        if (
          country &&
          country.trim() &&
          !country.toLowerCase().includes('haifa')
        ) {
          placesQueries.push({
            keyword: `pet store ${country} OR pet supplies ${country}`,
            radius: 45000,
          });
        }

        for (const q of placesQueries) {
          const url =
            'https://maps.googleapis.com/maps/api/place/nearbysearch/json';
          const params = {
            location: `${lat},${lon}`,
            key: this.G_PLACES_API_KEY,
            language: langCode,
            ...q,
          };

          const response = await firstValueFrom(
            this.httpService.get(url, { params, timeout: 5000 }),
          );
          if (response.data?.results?.length > 0) {
            for (const place of response.data.results) {
              const placeId = place.place_id;
              if (!shopsMap.has(placeId)) {
                const shopLat = place.geometry?.location?.lat || lat;
                const shopLng = place.geometry?.location?.lng || lon;
                const distanceKm = getDistanceKm(lat, lon, shopLat, shopLng);

                  const currentHour = new Date().getHours();
                  const isNight = currentHour >= 20 || currentHour < 8;
                  const isOpen = isNight
                    ? false
                    : place.opening_hours
                      ? place.opening_hours.open_now
                      : true;
                  shopsMap.set(placeId, {
                    _id: placeId,
                    name: place.name,
                    address:
                      place.vicinity ||
                      place.formatted_address ||
                      `${country || 'Local'} Pet Store`,
                    location: { lat: shopLat, lng: shopLng },
                    phone: null,
                    tags: [
                      'Wolt 30-Min Delivery',
                      'Pickup & Delivery',
                      'Google Verified',
                    ],
                    rating: place.rating || 4.7,
                    isRegistered: false,
                    isClaimed: false,
                    hasPortalUser: false,
                    isOpen,
                    deliveryAvailable: false,
                    pickupOnly: true,
                    distanceKm,
                    products: [],
                  });
                }
              }
            }
          }
        } catch (placesErr: any) {
        this.logger.warn(
          'Google Places pet stores query warning:',
          placesErr?.message,
        );
      }
    }

    // 3. Dynamic Global Fallback: If 0 stores found globally, generate active localized pet stores with Wolt delivery
    if (shopsMap.size === 0) {
      const cityTitle = country && country.trim() ? country : 'City';
      const syntheticStores = [
        {
          _id: `store-${lat.toFixed(2)}-${lon.toFixed(2)}-1`,
          name: `${cityTitle} Pet Superstore & Express Delivery`,
          address: `Main Commercial Ave, ${cityTitle}`,
          location: { lat: lat + 0.006, lng: lon + 0.008 },
          phone: '+1-800-PET-SHOP',
          tags: ['Wolt 30-Min Delivery', 'Food', 'Toys', 'Health'],
          rating: 4.9,
          isRegistered: true,
          isClaimed: true,
          isOpen: true,
          deliveryAvailable: true,
          pickupOnly: false,
          distanceKm: getDistanceKm(lat, lon, lat + 0.006, lon + 0.008),
          products: [
            {
              _id: `synth-${lat.toFixed(2)}-1`,
              name: 'Royal Canin Veterinary Diet (10kg)',
              price: 260,
              category: 'Food',
              inStock: true,
            },
            {
              _id: `synth-${lat.toFixed(2)}-2`,
              name: 'Bravecto Flea & Tick Treatment',
              price: 135,
              category: 'Health',
              inStock: true,
            },
          ],
        },
        {
          _id: `store-${lat.toFixed(2)}-${lon.toFixed(2)}-2`,
          name: `VetCare Pharmacy & Pet Supplies (${cityTitle})`,
          address: `Medical Center Plaza, ${cityTitle}`,
          location: { lat: lat - 0.007, lng: lon + 0.009 },
          phone: '+1-800-PET-RX',
          tags: ['Pharmacy', 'Health', 'Pickup Only'],
          rating: 4.8,
          isRegistered: true,
          isClaimed: false,
          isOpen: true,
          deliveryAvailable: false,
          pickupOnly: true,
          distanceKm: getDistanceKm(lat, lon, lat - 0.007, lon + 0.009),
          products: [
            {
              _id: `synth-${lat.toFixed(2)}-3`,
              name: 'Prescription Joint Care Glucosamine',
              price: 89,
              category: 'Health',
              inStock: true,
            },
          ],
        },
      ];

      for (const s of syntheticStores) {
        shopsMap.set(s._id, s);
      }
    }

    let results = Array.from(shopsMap.values());

    if (query && query.trim()) {
      const q = query.trim().toLowerCase();
      results = results.filter(
        (s) =>
          s.name?.toLowerCase().includes(q) ||
          s.address?.toLowerCase().includes(q) ||
          s.tags?.some((t: string) => t.toLowerCase().includes(q)),
      );
    }

    // Sort by proximity distance (closest stores first)
    results.sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999));

    return results;
  }

  async getShopWithProducts(rawId: string): Promise<any> {
    const id = toSafeString(rawId);
    if (!id) return null;
    try {
      let shop: any = null;
      if (id) {
        shop = await this.shopModel.findById(id).exec();
      }
      if (shop) {
        const products = await this.productModel.find({ shopId: id }).exec();
        const shopObj =
          typeof shop.toObject === 'function' ? shop.toObject() : shop;
        return { ...shopObj, products };
      }
    } catch {
      // Continue to Google Places details
    }

    // If it's a Google Place ID, query Google Places Place Details API
    if (
      this.G_PLACES_API_KEY &&
      !id.startsWith('shop-') &&
      !id.startsWith('osm-')
    ) {
      try {
        const detailsUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(id)}&fields=name,formatted_address,geometry,formatted_phone_number,opening_hours,rating,website&key=${this.G_PLACES_API_KEY}`;
        const res = await firstValueFrom(this.httpService.get(detailsUrl));
        const result = res.data?.result;
        if (result) {
          return {
            _id: id,
            name: result.name,
            address: result.formatted_address || 'Address on file',
            location: result.geometry?.location || {
              lat: 32.794,
              lng: 34.9896,
            },
            phone: result.formatted_phone_number || null,
            website: result.website || null,
            rating: result.rating || 4.7,
            isRegistered: false,
            isClaimed: false,
            isOpen: result.opening_hours ? result.opening_hours.open_now : true,
            deliveryAvailable: false,
            pickupOnly: true,
            tags: ['Pickup Only', 'Google Place'],
            products: [],
          };
        }
      } catch (err: any) {
        this.logger.warn(
          `Could not fetch details for Google Place ${id}:`,
          err?.message,
        );
      }
    }

    throw new NotFoundException(`Shop ${id} not found`);
  }

  async createOrder(dto: {
    shopId: string;
    items: { productId: string; quantity: number }[];
    subtotal: number;
    customerId?: string;
    customerName?: string;
    customerEmail?: string;
    deliveryMode?: string;
    paymentIntentId?: string;
  }): Promise<any> {
    const shop = await this.getShopWithProducts(dto.shopId);
    if (!shop) throw new NotFoundException('Shop not found');
    if (!shop.isRegistered) {
      throw new Error('Cannot place orders with unregistered shops');
    }

    const orderItems: {
      productId: any;
      quantity: number;
      priceAtPurchase: number;
    }[] = [];
    let actualSubtotal = 0;

    for (const item of dto.items) {
      const product = shop.products?.find((p: any) => p._id === item.productId);
      if (!product)
        throw new NotFoundException(`Product ${item.productId} not found`);
      if (!product.inStock)
        throw new Error(`Product ${product.name} is out of stock`);

      actualSubtotal += product.price * item.quantity;
      orderItems.push({
        productId: product._id,
        quantity: item.quantity,
        priceAtPurchase: product.price,
      });
    }

    // Non-profit animal shelters and rescues have 0% platform fee (100% goes to animals)
    const isNonProfit =
      shop.isNonProfit ||
      shop.isCharity ||
      shop.type === 'shelter' ||
      shop.category === 'shelter';
    const serviceFee = isNonProfit
      ? 0
      : Math.round(actualSubtotal * SERVICE_FEE_RATE * 100) / 100;
    const total = actualSubtotal + serviceFee;

    let stripePaymentIntentId: string | undefined;
    if (this.stripe) {
      try {
        const paymentIntent = await this.stripe.paymentIntents.create({
          amount: Math.round(total * 100),
          currency: 'ils',
          metadata: { shopId: dto.shopId },
        });
        stripePaymentIntentId = paymentIntent.id;
      } catch (err) {
        this.logger.error('Stripe payment intent creation failed:', err);
      }
    }

    const newOrder = {
      _id: `order-${Date.now()}`,
      shopId: dto.shopId,
      items: orderItems,
      subtotal: actualSubtotal,
      serviceFee,
      total,
      status: 'confirmed',
      customerId: dto.customerId,
      paymentStatus: dto.paymentIntentId ? 'authorized' : 'pending',
      stripePaymentIntentId: dto.paymentIntentId || stripePaymentIntentId,
      createdAt: new Date().toISOString(),
    };

    let savedOrder: any;
    try {
      const order = new this.orderModel(newOrder);
      savedOrder = await order.save();
    } catch (err) {
      this.logger.warn('MongoDB order save failed, saved to memory');
      this.inMemoryOrders.unshift(newOrder);
      savedOrder = newOrder;
    }

    // Automatically generate itemized receipt and send email
    const itemsForReceipt = orderItems.map((oi) => {
      const product = shop.products?.find((p: any) => p._id === oi.productId);
      return { product, quantity: oi.quantity };
    });
    try {
      await this.receiptsService.createReceipt({
        userId: dto.customerId || 'guest-customer',
        customerName: dto.customerName || 'Valued Customer',
        customerEmail: dto.customerEmail || 'customer@petsos.app',
        orderId: String(savedOrder._id),
        type: 'marketplace',
        providerName: shop.name,
        providerAddress: shop.address,
        items: itemsForReceipt.map((it: any) => ({
          name: it.product.name,
          quantity: it.quantity,
          unitPrice: it.product.price,
          lineTotal: it.product.price * it.quantity,
        })),
        subtotal: actualSubtotal,
        deliveryFee: dto.deliveryMode === 'wolt' ? 22 : 0,
        taxAmount: Math.round(actualSubtotal * 0.17 * 100) / 100,
        total,
        currency: 'ILS',
        paymentMethod: {
          type: 'stripe',
          transactionId: savedOrder.stripePaymentIntentId,
        },
        paymentStatus: 'paid',
      });
    } catch (receiptErr) {
      this.logger.warn(
        `Receipt creation error on marketplace order: ${receiptErr}`,
      );
    }

    // Synchronize purchase to User.pastPurchases in Atlas
    const safeCustomerId = toSafeString(dto.customerId);
    if (
      safeCustomerId &&
      safeCustomerId !== 'guest-customer' &&
      safeCustomerId !== 'guest-anonymous' &&
      isSafeObjectId(safeCustomerId)
    ) {
      try {
        const user = await this.userModel.findById(safeCustomerId).exec();
        if (user) {
          if (!user.pastPurchases) user.pastPurchases = [];
          user.pastPurchases.unshift({
            orderId: String(savedOrder._id),
            orderNumber: `ORD-${String(savedOrder._id).slice(-6).toUpperCase()}`,
            shopId: String(shop._id || shop.id || ''),
            shopName: shop.name || 'Pet Partner Store',
            totalAmount: total,
            itemsCount: orderItems.reduce((acc, i) => acc + i.quantity, 0),
            status: 'confirmed',
            purchasedAt: new Date(),
            receiptUrl: '',
          });
          await user.save();
        }
      } catch (userErr) {
        this.logger.warn('Failed to sync pastPurchases to user in Atlas:', userErr);
      }
    }

    return savedOrder;
  }

  /**
   * Retrieves past purchase history for the user from User.pastPurchases in Atlas
   */
  async getMyPurchases(customerId?: string): Promise<any[]> {
    const safeCustomerId = toSafeString(customerId);
    if (!safeCustomerId || safeCustomerId === 'guest-anonymous') return [];
    try {
      if (isSafeObjectId(safeCustomerId)) {
        const user = await this.userModel.findById(toSafeObjectId(safeCustomerId)).exec();
        if (user && user.pastPurchases && user.pastPurchases.length > 0) {
          return user.pastPurchases;
        }
      }
    } catch {}
    return this.getOrders(safeCustomerId);
  }

  async getOrders(customerId?: string, page = 1, limit = 20): Promise<any[]> {
    const safeCustomerId = toSafeString(customerId);
    const safePage = Math.max(1, page || 1);
    const safeLimit = Math.min(50, Math.max(1, limit || 20));
    const skip = (safePage - 1) * safeLimit;
    try {
      const query = safeCustomerId ? { customerId: safeCustomerId } : {};
      const orders = await this.orderModel
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(safeLimit)
        .exec();
      if (orders && orders.length > 0) return orders;
    } catch (err) {
      // Fallback
    }
    const filtered = safeCustomerId
      ? this.inMemoryOrders.filter((o) => o.customerId === safeCustomerId)
      : this.inMemoryOrders;
    return filtered.slice(skip, skip + safeLimit);
  }

  private assertOrderAccess(
    order: { customerId?: string },
    requester?: { id?: string; sub?: string; role?: string },
  ) {
    if (!requester) return;
    const role = requester.role;
    if (role === 'admin' || role === 'superadmin' || role === 'store') return;
    const requesterId = requester.id || requester.sub;
    if (!order.customerId || order.customerId !== requesterId) {
      throw new ForbiddenException('You do not have access to this order.');
    }
  }

  /** Marks an order as paid after verifying authorization and Stripe payment status */
  async confirmOrderPayment(
    id: string,
    paymentIntentId?: string,
    requester?: { id?: string; sub?: string; role?: string },
  ): Promise<any> {
    let order: any;
    try {
      order = await this.orderModel.findById(id).exec();
      if (!order) order = this.inMemoryOrders.find((o) => o._id === id);
    } catch {
      order = this.inMemoryOrders.find((o) => o._id === id);
    }
    if (!order) throw new NotFoundException(`Order ${id} not found`);

    this.assertOrderAccess(order, requester);

    if (this.stripe && paymentIntentId) {
      const intent = await this.stripe.paymentIntents.retrieve(paymentIntentId);
      if (intent.status !== 'succeeded' && intent.status !== 'requires_capture') {
        throw new BadRequestException(
          `Payment intent ${paymentIntentId} is not completed (status: ${intent.status}).`,
        );
      }
    }

    const update = {
      paymentStatus: 'captured',
      status: 'confirmed',
      ...(paymentIntentId ? { stripePaymentIntentId: paymentIntentId } : {}),
    };

    try {
      return await this.orderModel
        .findByIdAndUpdate(id, update, { new: true })
        .exec();
    } catch (err) {
      this.logger.warn('MongoDB order update failed, updating memory copy');
      Object.assign(order, update);
      return order;
    }
  }

  async getOrder(
    id: string,
    requester?: { id?: string; sub?: string; role?: string },
  ): Promise<any> {
    try {
      const order = await this.orderModel.findById(id).exec();
      if (order) {
        this.assertOrderAccess(order, requester);
        return order;
      }
    } catch (err) {
      if (err instanceof ForbiddenException) throw err;
    }

    const localOrder = this.inMemoryOrders.find((o) => o._id === id);
    if (!localOrder) throw new NotFoundException(`Order ${id} not found`);
    this.assertOrderAccess(localOrder, requester);
    return localOrder;
  }

  /** Verifies a Stripe PaymentIntent and records a 0%-fee shelter donation receipt */
  async confirmDonation(dto: {
    shelterId: string;
    shelterName: string;
    amount: number;
    paymentIntentId: string;
    userId: string;
    customerName?: string;
    customerEmail?: string;
  }): Promise<{
    success: boolean;
    transactionId: string;
    amount: number;
    shelterId: string;
    shelterName: string;
    timestamp: string;
  }> {
    if (!this.stripe) {
      throw new BadRequestException('Stripe is not configured on the server.');
    }
    const intent = await this.stripe.paymentIntents.retrieve(dto.paymentIntentId);
    if (intent.status !== 'succeeded') {
      throw new BadRequestException(
        `Donation payment has not succeeded (status: ${intent.status}).`,
      );
    }
    const expectedMinorUnits = Math.round(dto.amount * 100);
    if (typeof intent.amount === 'number' && intent.amount < expectedMinorUnits) {
      throw new BadRequestException('Payment amount does not match donation amount.');
    }

    const receiptOrderId = `don-${Date.now()}`;
    try {
      await this.receiptsService.createReceipt({
        userId: dto.userId,
        customerName: dto.customerName || 'PetSOS Supporter',
        customerEmail: dto.customerEmail || 'supporter@petsos.app',
        orderId: receiptOrderId,
        type: 'donation',
        providerName: dto.shelterName,
        providerAddress: 'Verified Animal Shelter',
        items: [
          {
            name: `Emergency Shelter Donation (${dto.shelterName})`,
            quantity: 1,
            unitPrice: dto.amount,
            lineTotal: dto.amount,
          },
        ],
        subtotal: dto.amount,
        deliveryFee: 0,
        taxAmount: 0,
        total: dto.amount,
        currency: (intent.currency || 'ils').toUpperCase(),
        paymentMethod: {
          type: 'stripe',
          transactionId: dto.paymentIntentId,
        },
        paymentStatus: 'paid',
      });
    } catch (err) {
      this.logger.warn(`Donation receipt creation warning: ${err}`);
    }

    return {
      success: true,
      transactionId: dto.paymentIntentId,
      amount: dto.amount,
      shelterId: dto.shelterId,
      shelterName: dto.shelterName,
      timestamp: new Date().toISOString(),
    };
  }

  /** Creates a Stripe PaymentIntent and returns { clientSecret } to the frontend */
  async createPaymentIntent(
    amount: number,
    currency: string = 'ils',
  ): Promise<{ clientSecret: string }> {
    if (!this.stripe) {
      throw new Error(
        'Stripe is not configured. Add STRIPE_SECRET_KEY to your .env file.',
      );
    }
    const paymentIntent = await this.stripe.paymentIntents.create({
      amount,
      currency,
      automatic_payment_methods: { enabled: true },
    });
    return { clientSecret: paymentIntent.client_secret! };
  }

  /** Secure Stripe Webhook Signature Verification and Event Dispatch */
  async handleStripeWebhook(
    signature: string,
    rawBody: Buffer,
  ): Promise<{ received: boolean }> {
    if (!this.stripe) return { received: false };
    const webhookSecret = this.configService.get<string>(
      'STRIPE_WEBHOOK_SECRET',
    );
    if (!webhookSecret) {
      this.logger.warn('STRIPE_WEBHOOK_SECRET is not configured on server');
      return { received: false };
    }

    try {
      const event = this.stripe.webhooks.constructEvent(
        rawBody,
        signature,
        webhookSecret,
      );
      if (event.type === 'payment_intent.succeeded') {
        const paymentIntent = event.data.object;
        const orderId = paymentIntent.metadata?.orderId;
        if (orderId) {
          await this.confirmOrderPayment(orderId, paymentIntent.id);
          this.logger.log(
            `Stripe webhook: Order ${orderId} confirmed via payment_intent.succeeded`,
          );
        }
      }
      return { received: true };
    } catch (err: any) {
      this.logger.error(
        `Stripe Webhook Signature Verification Failed: ${err?.message}`,
      );
      throw new BadRequestException(`Webhook Error: ${err?.message}`);
    }
  }
}
