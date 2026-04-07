import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { DriverStatus } from '@prisma/client';
import { paginate, PaginationDto } from '../../common/utils/pagination.util';
import {
  UpdateDriverProfileDto,
  UpdateLocationDto,
  ToggleAvailabilityDto,
  UploadDocumentDto,
  ReviewDriverDto,
  RateDriverDto,
  CollectPaymentDto,
} from './dto/driver.dto';

@Injectable()
export class DriversService {
  private readonly logger = new Logger(DriversService.name);

  constructor(private prisma: PrismaService) {}

  async getMyProfile(userId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true } },
        documents: true,
      },
    });
    if (!driver) throw new NotFoundException('Driver profile not found');
    return driver;
  }

  async getProfile(driverId: string) {
    const driver = await this.prisma.driver.findUnique({
      where: { id: driverId },
      include: {
        user: { select: { id: true, name: true, phone: true } },
        documents: { where: { type: 'PROFILE_PHOTO' } },
      },
    });
    if (!driver) throw new NotFoundException('Driver not found');
    return driver;
  }

  async updateProfile(userId: string, dto: UpdateDriverProfileDto) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });
    return this.prisma.driver.update({
      where: { id: driver.id },
      data: dto,
    });
  }

  async updateLocation(userId: string, dto: UpdateLocationDto) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });

    await this.prisma.$transaction([
      this.prisma.driver.update({
        where: { id: driver.id },
        data: {
          currentLat: dto.lat,
          currentLng: dto.lng,
          locationUpdatedAt: new Date(),
        },
      }),
      this.prisma.driverLocation.create({
        data: {
          driverId: driver.id,
          lat: dto.lat,
          lng: dto.lng,
          heading: dto.heading,
          speed: dto.speed,
          accuracy: dto.accuracy,
        },
      }),
    ]);

    return { updated: true };
  }

  async toggleAvailability(userId: string, dto: ToggleAvailabilityDto) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });

    if (driver.status !== DriverStatus.APPROVED) {
      throw new ForbiddenException('Only approved drivers can toggle availability');
    }

    return this.prisma.driver.update({
      where: { id: driver.id },
      data: { isAvailable: dto.available },
      select: { id: true, isAvailable: true },
    });
  }

  async uploadDocument(userId: string, dto: UploadDocumentDto) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });

    const existing = await this.prisma.driverDocument.findFirst({
      where: { driverId: driver.id, type: dto.type as any },
    });

    if (existing) {
      return this.prisma.driverDocument.update({
        where: { id: existing.id },
        data: {
          url: dto.url,
          expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
          verifiedAt: null,
          verifiedBy: null,
        },
      });
    }

    return this.prisma.driverDocument.create({
      data: {
        driverId: driver.id,
        type: dto.type as any,
        url: dto.url,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : undefined,
      },
    });
  }

  async getCurrentOrder(userId: string) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });
    const order = await this.prisma.order.findFirst({
      where: {
        driverId: driver.id,
        status: {
          in: ['ASSIGNED', 'ACCEPTED', 'ARRIVED_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_DROPOFF'],
        },
      },
      include: {
        merchant: { select: { companyName: true } },
        statusHistory: {
          orderBy: { createdAt: 'desc' },
          take: 5,
        },
      },
    });
    return order;
  }

  async getEarnings(userId: string, pagination: PaginationDto) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });

    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where: { driverId: driver.id, status: 'DELIVERED' },
        orderBy: { deliveredAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
        select: {
          id: true,
          orderNumber: true,
          deliveredAt: true,
          driverEarnings: true,
          deliveryType: true,
        },
      }),
      this.prisma.order.count({ where: { driverId: driver.id, status: 'DELIVERED' } }),
    ]);

    const total_earned = await this.prisma.order.aggregate({
      where: { driverId: driver.id, status: 'DELIVERED' },
      _sum: { driverEarnings: true },
    });

    return {
      ...paginate(orders, total, pagination),
      totalEarned: total_earned._sum.driverEarnings ?? 0,
    };
  }

  // Admin operations
  async findAll(pagination: PaginationDto, filters: { status?: DriverStatus; search?: string }) {
    const where: Record<string, any> = {};

    if (filters.status) where['status'] = filters.status;
    if (filters.search) {
      where['user'] = {
        OR: [
          { name: { contains: filters.search, mode: 'insensitive' } },
          { phone: { contains: filters.search } },
        ],
      };
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.driver.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, phone: true, email: true } },
          documents: true,
        },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.driver.count({ where }),
    ]);

    return paginate(data, total, pagination);
  }

  async review(driverId: string, adminUserId: string, dto: ReviewDriverDto) {
    const driver = await this.prisma.driver.findUnique({ where: { id: driverId } });
    if (!driver) throw new NotFoundException('Driver not found');

    return this.prisma.driver.update({
      where: { id: driverId },
      data: {
        status: dto.status as DriverStatus,
        rejectionReason: dto.rejectionReason,
        reviewedBy: adminUserId,
        reviewedAt: new Date(),
      },
    });
  }

  async rateDriver(orderId: string, merchantId: string, dto: RateDriverDto) {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
      include: { driver: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.merchantId !== merchantId) throw new ForbiddenException();
    if (order.status !== 'DELIVERED') {
      throw new BadRequestException('Can only rate delivered orders');
    }
    if (!order.driver) throw new BadRequestException('No driver assigned to this order');

    const existingRating = await this.prisma.driverRating.findUnique({
      where: { orderId },
    });
    if (existingRating) throw new BadRequestException('Order already rated');

    await this.prisma.$transaction(async (tx) => {
      await tx.driverRating.create({
        data: {
          driverId: order.driver!.id,
          orderId,
          rating: dto.rating,
          comment: dto.comment,
        },
      });

      const stats = await tx.driverRating.aggregate({
        where: { driverId: order.driver!.id },
        _avg: { rating: true },
        _count: true,
      });

      await tx.driver.update({
        where: { id: order.driver!.id },
        data: {
          rating: stats._avg.rating ?? 5,
          totalRatings: stats._count,
        },
      });
    });

    return { success: true };
  }

  async collectPayment(userId: string, orderId: string, dto: CollectPaymentDto) {
    const driver = await this.prisma.driver.findUniqueOrThrow({ where: { userId } });

    const order = await this.prisma.order.findFirst({
      where: {
        id: orderId,
        driverId: driver.id,
        status: { in: ['ARRIVED_DROPOFF', 'DELIVERED'] },
      },
    });

    if (!order) {
      throw new NotFoundException('Order not found or not in a collectible state');
    }

    if (order.paymentStatus === 'PAID') {
      throw new BadRequestException('Payment already collected for this order');
    }

    const expectedAmount = order.isCOD && order.codAmount
      ? Number(order.codAmount)
      : Number(order.totalAmount);

    if (dto.amountCollected < expectedAmount) {
      throw new BadRequestException(
        `Collected amount (${dto.amountCollected}) is less than required (${expectedAmount})`,
      );
    }

    // For CARD_ON_DELIVERY, a Geidea terminal reference is required
    if (dto.method === 'CARD_ON_DELIVERY' && !dto.geideaReference) {
      throw new BadRequestException('Geidea terminal reference is required for card payments');
    }

    const changeAmount = dto.amountCollected - expectedAmount;

    await this.prisma.$transaction(async (tx) => {
      // Update order payment status
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'PAID',
          paymentMethod: dto.method as any,
          paymentReference: dto.geideaReference,
        },
      });

      // For CASH or CARD_ON_DELIVERY: increment driver codBalance
      if (order.isCOD) {
        const driverWallet = await tx.wallet.findUnique({ where: { userId } });
        if (driverWallet) {
          await tx.wallet.update({
            where: { id: driverWallet.id },
            data: { codBalance: { increment: expectedAmount } },
          });

          await tx.walletTransaction.create({
            data: {
              walletId: driverWallet.id,
              orderId: order.id,
              type: 'COD_COLLECTED',
              direction: 'CREDIT',
              amount: expectedAmount,
              balanceBefore: Number(driverWallet.codBalance),
              balanceAfter: Number(driverWallet.codBalance) + expectedAmount,
              description: `COD collected for order ${order.orderNumber}`,
            },
          });
        }
      }
    });

    this.logger.log(`Payment collected for order ${order.orderNumber} by driver ${driver.id} — method: ${dto.method}`);

    return {
      success: true,
      orderNumber: order.orderNumber,
      method: dto.method,
      amountCollected: dto.amountCollected,
      changeAmount: Math.round(changeAmount * 1000) / 1000,
      geideaReference: dto.geideaReference ?? null,
      message: 'Payment collected successfully',
    };
  }
}
