jest.mock('stripe', () => {
  return jest.fn().mockImplementation(() => ({
    paymentIntents: {
      create: jest.fn().mockResolvedValue({
        id: 'pi_mock_123',
        client_secret: 'sec_mock_123',
      }),
      retrieve: jest.fn().mockResolvedValue({
        id: 'pi_test_123',
        status: 'succeeded',
        amount: 5000,
        currency: 'ils',
      }),
    },
  }));
});

import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { ConfigService } from '@nestjs/config';
import { HttpService } from '@nestjs/axios';
import { of } from 'rxjs';
import { MarketplaceService } from './marketplace.service';
import { PetShop } from '../schemas/pet-shop.schema';
import { Product } from '../schemas/product.schema';
import { Order } from '../schemas/order.schema';
import { ReceiptsService } from '../receipts/receipts.service';
import { User } from '../schemas/user.schema';

describe('MarketplaceService', () => {
  let service: MarketplaceService;

  const mockUserModel: any = {
    findById: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    }),
    findByIdAndUpdate: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue(null),
    }),
  };

  const mockShopModel: any = {
    countDocuments: jest.fn().mockResolvedValue(1),
    find: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue([
        {
          _id: 'shop-haifa-1',
          name: 'PetBuy Haifa',
          isRegistered: true,
          deliveryAvailable: true,
          products: [],
        },
      ]),
    }),
    findById: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue({
        _id: 'shop-haifa-1',
        name: 'PetBuy Haifa',
        isRegistered: true,
        toObject: () => ({
          _id: 'shop-haifa-1',
          name: 'PetBuy Haifa',
          isRegistered: true,
        }),
      }),
    }),
    create: jest.fn(),
  };

  const mockProductModel: any = {
    find: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue([
        {
          _id: 'prod-1',
          name: 'Royal Canin Dog Food',
          price: 289,
          inStock: true,
          shopId: 'shop-haifa-1',
        },
      ]),
    }),
    findByIdAndUpdate: jest.fn().mockReturnValue({
      exec: jest
        .fn()
        .mockResolvedValue({ _id: 'prod-1', name: 'Updated Product' }),
    }),
    findByIdAndDelete: jest.fn().mockReturnValue({
      exec: jest.fn().mockResolvedValue({ _id: 'prod-1' }),
    }),
    create: jest.fn(),
  };

  const mockOrderModel: any = jest.fn().mockImplementation((dto) => ({
    ...dto,
    save: jest.fn().mockResolvedValue({ _id: 'order-123', ...dto }),
  }));

  mockOrderModel.find = jest.fn().mockReturnValue({
    sort: jest.fn().mockReturnValue({
      limit: jest.fn().mockReturnValue({
        exec: jest
          .fn()
          .mockResolvedValue([
            { _id: 'order-123', total: 296.23, status: 'confirmed' },
          ]),
      }),
    }),
  });

  mockOrderModel.findById = jest.fn().mockReturnValue({
    exec: jest.fn().mockResolvedValue({
      _id: 'order-123',
      total: 296.23,
      status: 'confirmed',
    }),
  });

  mockOrderModel.findByIdAndUpdate = jest.fn().mockReturnValue({
    exec: jest.fn().mockResolvedValue({
      _id: 'order-123',
      status: 'confirmed',
      paymentStatus: 'captured',
    }),
  });

  const mockConfigService = {
    get: jest.fn().mockImplementation((key: string) => {
      if (key === 'STRIPE_SECRET_KEY') return 'sk_test_mock_stripe_key';
      return null;
    }),
  };

  const mockHttpService = {
    get: jest.fn().mockReturnValue(of({ data: { results: [] } })),
  };

  const mockReceiptsService = {
    createReceipt: jest
      .fn()
      .mockResolvedValue({ receiptNumber: 'REC-2026-1001', total: 100 }),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        MarketplaceService,
        { provide: getModelToken(PetShop.name), useValue: mockShopModel },
        { provide: getModelToken(Product.name), useValue: mockProductModel },
        { provide: getModelToken(Order.name), useValue: mockOrderModel },
        { provide: getModelToken(User.name), useValue: mockUserModel },
        { provide: ConfigService, useValue: mockConfigService },
        { provide: HttpService, useValue: mockHttpService },
        { provide: ReceiptsService, useValue: mockReceiptsService },
      ],
    }).compile();

    service = module.get<MarketplaceService>(MarketplaceService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should list pet shops', async () => {
    const shops = await service.getShops();
    expect(Array.isArray(shops)).toBe(true);
    expect(shops.length).toBeGreaterThan(0);
  });

  it('should fetch shop with its products', async () => {
    const shop = await service.getShopWithProducts('shop-haifa-1');
    expect(shop).toBeDefined();
    expect(shop._id).toBe('shop-haifa-1');
  });

  it('should calculate correct service fee (2.5%) when creating an order', async () => {
    const order = await service.createOrder({
      shopId: 'shop-haifa-1',
      items: [{ productId: 'prod-1', quantity: 1 }],
      subtotal: 289,
    });

    expect(order).toBeDefined();
    expect(order.subtotal).toBe(289);
    expect(order.serviceFee).toBe(7.23); // 289 * 0.025 rounded
    expect(order.total).toBe(296.23);
  });

  it('should confirm payment for an order', async () => {
    const confirmed = await service.confirmOrderPayment(
      'order-123',
      'pi_test_123',
    );
    expect(confirmed.paymentStatus).toBe('captured');
    expect(confirmed.status).toBe('confirmed');
  });

  it('should verify Stripe payment intent and record 0%-fee donation receipt', async () => {
    const result = await service.confirmDonation({
      shelterId: 'shelter-1',
      shelterName: 'Haifa Rescue',
      amount: 50,
      paymentIntentId: 'pi_test_123',
      userId: 'user-1',
    });
    expect(result.success).toBe(true);
    expect(result.transactionId).toBe('pi_test_123');
    expect(mockReceiptsService.createReceipt).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'donation',
        total: 50,
        deliveryFee: 0,
        taxAmount: 0,
      }),
    );
  });
});
