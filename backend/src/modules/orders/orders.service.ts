import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import {
  CreateOrderDto,
  PricingQuoteDto,
  AssignDriverDto,
  CancelOrderDto,
  DeliverOrderDto,
} from './dto/order.dto';
import { OrderStatus, UserRole, DeliveryType, Prisma } from '@prisma/client';
import { generateOrderNumber } from '../../common/utils/generators.util';
import { paginate, PaginationDto } from '../../common/utils/pagination.util';
import { TrackingGateway } from '../tracking/tracking.gateway';

const VALID_TRANSITIONS: Partial<Record<OrderStatus, OrderStatus[]>> = {
  [OrderStatus.PENDING]: [OrderStatus.ASSIGNED, OrderStatus.CANCELLED],
  [OrderStatus.ASSIGNED]: [OrderStatus.ACCEPTED, OrderStatus.PENDING, OrderStatus.CANCELLED],
  [OrderStatus.ACCEPTED]: [OrderStatus.ARRIVED_PICKUP, OrderStatus.CANCELLED],
  [OrderStatus.ARRIVED_PICKUP]: [OrderStatus.PICKED_UP],
  [OrderStatus.PICKED_UP]: [OrderStatus.IN_TRANSIT],
  [OrderStatus.IN_TRANSIT]: [OrderStatus.ARRIVED_DROPOFF],
  [OrderStatus.ARRIVED_DROPOFF]: [OrderStatus.DELIVERED, OrderStatus.FAILED_DELIVERY],
  [OrderStatus.FAILED_DELIVERY]: [OrderStatus.RETURNED, OrderStatus.ASSIGNED],
};

@Injectable()
export class OrdersService {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    private prisma: PrismaService,
    private trackingGateway: TrackingGateway,
  ) {}

  async getQuote(dto: PricingQuoteDto) {
    const distanceKm = this.calculateDistance(
      dto.pickupLat,
      dto.pickupLng,
      dto.dropoffLat,
      dto.dropoffLng,
    );

    const pricing = await this.getActivePricing(dto.deliveryType);
    const surge = await this.getActiveSurge(dto.deliveryType);

    const baseFee = Number(pricing.baseFee);
    const feePerKm = Number(pricing.feePerKm);
    const multiplier = surge ? Number(surge.multiplier) : 1.0;

    let deliveryFee = (baseFee + feePerKm * distanceKm) * multiplier;
    const minFee = Number(pricing.minFee);
    const maxFee = pricing.maxFee ? Number(pricing.maxFee) : null;

    if (deliveryFee < minFee) deliveryFee = minFee;
    if (maxFee && deliveryFee > maxFee) deliveryFee = maxFee;

    const vatAmount = deliveryFee * 0.15;
    const total = deliveryFee + vatAmount;

    return {
      distanceKm: Math.round(distanceKm * 100) / 100,
      baseFee: Math.round(baseFee * 100) / 100,
      deliveryFee: Math.round(deliveryFee * 100) / 100,
      surgeMultiplier: multiplier,
      isSurge: multiplier > 1.0,
      vatAmount: Math.round(vatAmount * 100) / 100,
      totalAmount: Math.round(total * 100) / 100,
      estimatedMinutes: dto.deliveryType === DeliveryType.EXPRESS
        ? Math.round(distanceKm * 3 + 15)
        : null,
    };
  }

  async create(merchantId: string, dto: CreateOrderDto, sourceIp?: string) {
    const quote = await this.getQuote({
      pickupLat: dto.pickupLat,
      pickupLng: dto.pickupLng,
      dropoffLat: dto.dropoffLat,
      dropoffLng: dto.dropoffLng,
      deliveryType: dto.deliveryType,
    });

    const commission = await this.getCommission(dto.deliveryType);
    const commissionAmount = quote.deliveryFee * Number(commission.percentage) / 100
      + Number(commission.fixedAmount);

    const orderNumber = generateOrderNumber();

    const order = await this.prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber,
          merchantId,
          pickupName: dto.pickupName,
          pickupPhone: dto.pickupPhone,
          pickupAddressLine: dto.pickupAddressLine,
          pickupLat: dto.pickupLat,
          pickupLng: dto.pickupLng,
          pickupNotes: dto.pickupNotes,
          recipientName: dto.recipientName,
          recipientPhone: dto.recipientPhone,
          dropoffAddressLine: dto.dropoffAddressLine,
          dropoffLat: dto.dropoffLat,
          dropoffLng: dto.dropoffLng,
          dropoffNotes: dto.dropoffNotes,
          deliveryType: dto.deliveryType,
          paymentMethod: dto.paymentMethod,
          packageDescription: dto.packageDescription,
          packageWeight: dto.packageWeight,
          packageCount: dto.packageCount ?? 1,
          isCOD: dto.isCOD ?? false,
          codAmount: dto.codAmount,
          distanceKm: quote.distanceKm,
          baseFee: quote.baseFee,
          deliveryFee: quote.deliveryFee,
          surgeMultiplier: quote.surgeMultiplier,
          commissionAmount: Math.round(commissionAmount * 1000) / 1000,
          totalAmount: quote.totalAmount,
          vatAmount: quote.vatAmount,
          scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : null,
          sourceIp,
          isApiOrder: !!sourceIp,
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: created.id,
          toStatus: OrderStatus.PENDING,
          changedBy: merchantId,
          changedByRole: UserRole.MERCHANT,
        },
      });

      return created;
    });

    this.logger.log(`Order created: ${order.orderNumber}`);
    return order;
  }

  async findAll(
    filters: {
      merchantId?: string;
      driverId?: string;
      status?: OrderStatus;
      deliveryType?: DeliveryType;
      search?: string;
    },
    pagination: PaginationDto,
  ) {
    const where: Prisma.OrderWhereInput = {};

    if (filters.merchantId) where.merchantId = filters.merchantId;
    if (filters.driverId) where.driverId = filters.driverId;
    if (filters.status) where.status = filters.status;
    if (filters.deliveryType) where.deliveryType = filters.deliveryType;
    if (filters.search) {
      where.OR = [
        { orderNumber: { contains: filters.search, mode: 'insensitive' } },
        { recipientName: { contains: filters.search, mode: 'insensitive' } },
        { recipientPhone: { contains: filters.search } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: {
          driver: { include: { user: { select: { name: true, phone: true } } } },
          merchant: { select: { companyName: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return paginate(data, total, pagination);
  }

  async findOne(id: string, requesterId?: string, requesterRole?: UserRole) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        statusHistory: { orderBy: { createdAt: 'asc' } },
        driver: { include: { user: { select: { name: true, phone: true, avatarUrl: true } } } },
        merchant: { select: { companyName: true, logoUrl: true } },
      },
    });

    if (!order) throw new NotFoundException('Order not found');

    if (
      requesterRole === UserRole.MERCHANT &&
      requesterId &&
      order.merchantId !== requesterId
    ) {
      throw new ForbiddenException('Access denied');
    }

    if (
      requesterRole === UserRole.DRIVER &&
      requesterId &&
      order.driverId !== requesterId
    ) {
      throw new ForbiddenException('Access denied');
    }

    return order;
  }

  async findByTracking(orderNumber: string) {
    const order = await this.prisma.order.findUnique({
      where: { orderNumber },
      select: {
        orderNumber: true,
        status: true,
        recipientName: true,
        deliveryType: true,
        dropoffAddressLine: true,
        statusHistory: {
          select: { toStatus: true, createdAt: true, note: true },
          orderBy: { createdAt: 'asc' },
        },
        driver: {
          select: {
            currentLat: true,
            currentLng: true,
            vehicleType: true,
            user: { select: { name: true } },
          },
        },
        deliveredAt: true,
        createdAt: true,
      },
    });

    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async assignDriver(orderId: string, dto: AssignDriverDto, adminId: string) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });

    this.assertValidTransition(order.status, OrderStatus.ASSIGNED);

    const driver = await this.prisma.driver.findFirst({
      where: { id: dto.driverId, status: 'APPROVED' },
    });
    if (!driver) throw new NotFoundException('Driver not found or not approved');

    return this.updateOrderStatus(
      orderId,
      OrderStatus.ASSIGNED,
      adminId,
      UserRole.ADMIN,
      { driver: { connect: { id: dto.driverId } }, assignedAt: new Date() },
    );
  }

  async driverAccept(orderId: string, driverId: string) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.driverId !== driverId) throw new ForbiddenException('Not your order');
    this.assertValidTransition(order.status, OrderStatus.ACCEPTED);
    return this.updateOrderStatus(orderId, OrderStatus.ACCEPTED, driverId, UserRole.DRIVER);
  }

  async driverReject(orderId: string, driverId: string, reason: string) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.driverId !== driverId) throw new ForbiddenException('Not your order');

    return this.updateOrderStatus(
      orderId,
      OrderStatus.PENDING,
      driverId,
      UserRole.DRIVER,
      { driver: { disconnect: true }, assignedAt: null },
      reason,
    );
  }

  async driverArrivePickup(orderId: string, driverId: string) {
    return this.driverStatusUpdate(orderId, driverId, OrderStatus.ARRIVED_PICKUP);
  }

  async driverPickup(orderId: string, driverId: string) {
    return this.driverStatusUpdate(orderId, driverId, OrderStatus.PICKED_UP, {
      pickedUpAt: new Date(),
    });
  }

  async driverArriveDropoff(orderId: string, driverId: string) {
    return this.driverStatusUpdate(orderId, driverId, OrderStatus.ARRIVED_DROPOFF);
  }

  async driverDeliver(orderId: string, driverId: string, dto: DeliverOrderDto) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.driverId !== driverId) throw new ForbiddenException('Not your order');
    this.assertValidTransition(order.status, OrderStatus.DELIVERED);

    const updated = await this.updateOrderStatus(
      orderId,
      OrderStatus.DELIVERED,
      driverId,
      UserRole.DRIVER,
      {
        deliveredAt: new Date(),
        deliveredToName: dto.deliveredToName,
        proofImageUrl: dto.proofImageUrl,
        paymentStatus: order.paymentMethod !== 'ONLINE' ? 'PAID' : undefined,
      },
    );

    await this.handlePostDelivery(order.id);
    return updated;
  }

  async driverFailDelivery(orderId: string, driverId: string, reason: string) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.driverId !== driverId) throw new ForbiddenException('Not your order');
    this.assertValidTransition(order.status, OrderStatus.FAILED_DELIVERY);

    await this.prisma.order.update({
      where: { id: orderId },
      data: { deliveryAttempts: { increment: 1 } },
    });

    return this.updateOrderStatus(
      orderId,
      OrderStatus.FAILED_DELIVERY,
      driverId,
      UserRole.DRIVER,
      {},
      reason,
    );
  }

  async cancel(orderId: string, requesterId: string, requesterRole: UserRole, dto: CancelOrderDto) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });

    if (requesterRole === UserRole.MERCHANT && order.merchantId !== requesterId) {
      throw new ForbiddenException('Access denied');
    }

    const cancellableStatuses: OrderStatus[] = [
      OrderStatus.PENDING,
      OrderStatus.ASSIGNED,
    ];

    if (!cancellableStatuses.includes(order.status)) {
      throw new BadRequestException(
        `Cannot cancel order in status: ${order.status}`,
      );
    }

    return this.updateOrderStatus(
      orderId,
      OrderStatus.CANCELLED,
      requesterId,
      requesterRole,
      { cancelledAt: new Date() },
      dto.reason,
    );
  }

  private async driverStatusUpdate(
    orderId: string,
    driverId: string,
    toStatus: OrderStatus,
    extraData?: Prisma.OrderUpdateInput,
  ) {
    const order = await this.prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    if (order.driverId !== driverId) throw new ForbiddenException('Not your order');
    this.assertValidTransition(order.status, toStatus);
    return this.updateOrderStatus(orderId, toStatus, driverId, UserRole.DRIVER, extraData);
  }

  private async updateOrderStatus(
    orderId: string,
    toStatus: OrderStatus,
    changedBy: string,
    changedByRole: UserRole,
    extraData?: Prisma.OrderUpdateInput,
    note?: string,
  ) {
    const result = await this.prisma.$transaction(async (tx) => {
      const current = await tx.order.findUniqueOrThrow({ where: { id: orderId } });

      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: toStatus, ...extraData },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId,
          fromStatus: current.status,
          toStatus,
          changedBy,
          changedByRole,
          note,
        },
      });

      return updated;
    });

    this.trackingGateway.emitOrderStatusUpdate(result);
    return result;
  }

  private assertValidTransition(from: OrderStatus, to: OrderStatus) {
    const allowed = VALID_TRANSITIONS[from] ?? [];
    if (!allowed.includes(to)) {
      throw new BadRequestException(
        `Invalid status transition from ${from} to ${to}`,
      );
    }
  }

  private async handlePostDelivery(orderId: string) {
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id: orderId },
      include: { merchant: true },
    });

    await this.prisma.recipientProfile.upsert({
      where: { phone: order.recipientPhone },
      create: {
        phone: order.recipientPhone,
        totalOrders: 1,
        successfulOrders: 1,
        lastOrderAt: new Date(),
      },
      update: {
        totalOrders: { increment: 1 },
        successfulOrders: { increment: 1 },
        lastOrderAt: new Date(),
        reliabilityScore: {
          set: await this.recalculateReliability(order.recipientPhone, 'success'),
        },
      },
    });

    this.logger.log(`Post-delivery processing for order ${orderId}`);
  }

  private async recalculateReliability(phone: string, outcome: 'success' | 'fail' | 'reject') {
    const profile = await this.prisma.recipientProfile.findUnique({ where: { phone } });
    if (!profile) return 100.0;

    const total = profile.totalOrders + 1;
    const successful = profile.successfulOrders + (outcome === 'success' ? 1 : 0);
    return Math.round((successful / total) * 100 * 100) / 100;
  }

  async requestReturn(orderId: string, merchantId: string, reason: string): Promise<any> {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, merchantId },
      include: { returnRequest: true },
    });

    if (!order) throw new NotFoundException('Order not found');

    if (!['DELIVERED', 'FAILED_DELIVERY', 'RETURNED'].includes(order.status)) {
      throw new BadRequestException(
        'Return can only be requested for delivered or failed orders',
      );
    }

    if (order.returnRequest) {
      throw new BadRequestException('A return request already exists for this order');
    }

    // Calculate return fee: same as original delivery fee
    const returnFee = order.deliveryFee;

    const returnRequest = await this.prisma.returnRequest.create({
      data: {
        orderId: order.id,
        reason,
        returnFee,
        status: 'PENDING',
      },
    });

    this.logger.log(`Return request created for order ${order.orderNumber} by merchant ${merchantId}`);
    return returnRequest;
  }

  private calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return (deg * Math.PI) / 180;
  }

  private async getActivePricing(deliveryType: DeliveryType) {
    const rule = await this.prisma.pricingRule.findFirst({
      where: { deliveryType, isActive: true },
    });
    if (!rule) {
      throw new BadRequestException(`No active pricing rule for ${deliveryType}`);
    }
    return rule;
  }

  private async getActiveSurge(deliveryType: DeliveryType) {
    const now = new Date();
    const currentDay = now.getDay();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;

    return this.prisma.surgePricing.findFirst({
      where: {
        deliveryType,
        isActive: true,
        daysOfWeek: { has: currentDay },
        startTime: { lte: currentTime },
        endTime: { gte: currentTime },
      },
    });
  }

  private async getCommission(deliveryType: DeliveryType) {
    const rule = await this.prisma.commissionRule.findFirst({
      where: { deliveryType, isActive: true },
      orderBy: { effectiveFrom: 'desc' },
    });
    return rule ?? { percentage: 0, fixedAmount: 0 };
  }
}
