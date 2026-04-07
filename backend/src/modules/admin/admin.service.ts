import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { paginate, PaginationDto } from '../../common/utils/pagination.util';
import { UserRole, OrderStatus, DeliveryType, WalletTransactionType } from '@prisma/client';
import { WalletService } from '../wallet/wallet.service';
import { DriversService } from '../drivers/drivers.service';
import { ReviewDriverDto } from '../drivers/dto/driver.dto';
import { IsString, IsNumber, IsOptional, IsBoolean, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRewardTierDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsNumber()
  deliveryTarget: number;

  @ApiProperty()
  @IsNumber()
  rewardAmount: number;

  @ApiPropertyOptional({ enum: DeliveryType })
  @IsOptional()
  @IsEnum(DeliveryType)
  deliveryType?: DeliveryType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

@Injectable()
export class AdminService {
  constructor(
    private prisma: PrismaService,
    private walletService: WalletService,
    private driversService: DriversService,
  ) {}

  async getDashboardStats() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [totalOrders, todayOrders, totalDrivers, activeDrivers, totalMerchants, pendingWithdrawals] =
      await this.prisma.$transaction([
        this.prisma.order.count(),
        this.prisma.order.count({ where: { createdAt: { gte: today } } }),
        this.prisma.driver.count(),
        this.prisma.driver.count({ where: { isAvailable: true, status: 'APPROVED' } }),
        this.prisma.merchant.count(),
        this.prisma.withdrawalRequest.count({ where: { status: 'PENDING' } }),
      ]);

    const revenueToday = await this.prisma.order.aggregate({
      where: { status: 'DELIVERED', deliveredAt: { gte: today } },
      _sum: { totalAmount: true },
    });

    const ordersByStatus = await this.prisma.order.groupBy({
      by: ['status'],
      _count: true,
    });

    return {
      totalOrders,
      todayOrders,
      totalDrivers,
      activeDrivers,
      totalMerchants,
      pendingWithdrawals,
      revenueToday: revenueToday._sum.totalAmount ?? 0,
      ordersByStatus: ordersByStatus.reduce(
        (acc, item) => ({ ...acc, [item.status]: item._count }),
        {} as Record<OrderStatus, number>,
      ),
    };
  }

  async getOrders(
    pagination: PaginationDto,
    filters: { status?: OrderStatus; search?: string; merchantId?: string; driverId?: string },
  ) {
    const where: Record<string, any> = {};
    if (filters.status) where['status'] = filters.status;
    if (filters.merchantId) where['merchantId'] = filters.merchantId;
    if (filters.driverId) where['driverId'] = filters.driverId;
    if (filters.search) {
      where['OR'] = [
        { orderNumber: { contains: filters.search, mode: 'insensitive' } },
        { recipientName: { contains: filters.search, mode: 'insensitive' } },
        { recipientPhone: { contains: filters.search } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        include: {
          merchant: { select: { companyName: true } },
          driver: { include: { user: { select: { name: true } } } },
        },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.order.count({ where }),
    ]);

    return paginate(data, total, pagination);
  }

  async getDrivers(pagination: PaginationDto, filters: any) {
    return this.driversService.findAll(pagination, filters);
  }

  async reviewDriver(driverId: string, adminUserId: string, dto: ReviewDriverDto) {
    return this.driversService.review(driverId, adminUserId, dto);
  }

  async getMerchants(pagination: PaginationDto, filters: { search?: string }) {
    const where: Record<string, any> = {};
    if (filters.search) {
      where['OR'] = [
        { companyName: { contains: filters.search, mode: 'insensitive' } },
        { user: { phone: { contains: filters.search } } },
      ];
    }

    const [data, total] = await this.prisma.$transaction([
      this.prisma.merchant.findMany({
        where,
        include: { user: { select: { id: true, name: true, phone: true, email: true, isActive: true } } },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.merchant.count({ where }),
    ]);

    return paginate(data, total, pagination);
  }

  async toggleMerchantStatus(merchantId: string) {
    const merchant = await this.prisma.merchant.findUniqueOrThrow({
      where: { id: merchantId },
      include: { user: true },
    });
    return this.prisma.user.update({
      where: { id: merchant.userId },
      data: { isActive: !merchant.user.isActive },
      select: { id: true, isActive: true },
    });
  }

  async getWithdrawals(pagination: PaginationDto, status?: string) {
    const where: Record<string, any> = {};
    if (status) where['status'] = status;

    const [data, total] = await this.prisma.$transaction([
      this.prisma.withdrawalRequest.findMany({
        where,
        include: {
          wallet: {
            include: {
              user: { select: { id: true, name: true, phone: true, role: true } },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.withdrawalRequest.count({ where }),
    ]);

    return paginate(data, total, pagination);
  }

  async approveWithdrawal(id: string, adminUserId: string) {
    return this.walletService.approveWithdrawal(id, adminUserId);
  }

  async rejectWithdrawal(id: string, adminUserId: string, reason: string) {
    return this.walletService.rejectWithdrawal(id, adminUserId, reason);
  }

  async markWithdrawalPaid(id: string, adminUserId: string) {
    return this.walletService.markWithdrawalPaid(id, adminUserId);
  }

  async getAdminUsers(pagination: PaginationDto) {
    const [data, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where: { role: { in: [UserRole.ADMIN, UserRole.SUPER_ADMIN] } },
        select: { id: true, name: true, phone: true, email: true, role: true, isActive: true, createdAt: true },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.user.count({ where: { role: { in: [UserRole.ADMIN, UserRole.SUPER_ADMIN] } } }),
    ]);

    return paginate(data, total, pagination);
  }

  async getAuditLogs(pagination: PaginationDto) {
    const [data, total] = await this.prisma.$transaction([
      this.prisma.auditLog.findMany({
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
        include: { user: { select: { id: true, name: true, role: true } } },
      }),
      this.prisma.auditLog.count(),
    ]);
    return paginate(data, total, pagination);
  }

  async getComplaints(pagination: PaginationDto, status?: string) {
    const where: Record<string, any> = {};
    if (status) where['status'] = status;
    const [data, total] = await this.prisma.$transaction([
      this.prisma.complaint.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
        include: {
          order: { select: { orderNumber: true } },
          submittedBy: { select: { name: true, role: true } },
        },
      }),
      this.prisma.complaint.count({ where }),
    ]);
    return paginate(data, total, pagination);
  }

  async resolveComplaint(id: string, adminId: string, resolution: string) {
    return this.prisma.complaint.update({
      where: { id },
      data: { status: 'RESOLVED', resolution, resolvedBy: adminId, resolvedAt: new Date() },
    });
  }

  async getLiveDrivers() {
    return this.prisma.driver.findMany({
      where: { isAvailable: true, status: 'APPROVED' },
      select: {
        id: true,
        currentLat: true,
        currentLng: true,
        vehicleType: true,
        user: { select: { name: true, phone: true } },
        orders: {
          where: { status: { in: ['ASSIGNED', 'ACCEPTED', 'ARRIVED_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_DROPOFF'] } },
          select: { id: true, orderNumber: true, status: true },
          take: 1,
        },
      },
    });
  }

  async getRewardTiers(pagination: PaginationDto) {
    const [data, total] = await this.prisma.$transaction([
      this.prisma.rewardTier.findMany({
        orderBy: { deliveryTarget: 'asc' },
        skip: pagination.skip,
        take: pagination.limit,
        include: { _count: { select: { driverProgress: true } } },
      }),
      this.prisma.rewardTier.count(),
    ]);
    return paginate(data, total, pagination);
  }

  async createRewardTier(dto: CreateRewardTierDto) {
    return this.prisma.rewardTier.create({ data: dto });
  }

  async updateRewardTier(id: string, dto: Partial<CreateRewardTierDto>) {
    return this.prisma.rewardTier.update({ where: { id }, data: dto });
  }

  async deleteRewardTier(id: string) {
    await this.prisma.rewardTier.delete({ where: { id } });
    return { message: 'Reward tier deleted' };
  }

  async getReturnRequests(pagination: PaginationDto, status?: string) {
    const where = status ? { status } : {};
    const [data, total] = await this.prisma.$transaction([
      this.prisma.returnRequest.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
        include: {
          order: {
            select: {
              orderNumber: true,
              recipientName: true,
              recipientPhone: true,
              deliveredAt: true,
              merchant: { select: { companyName: true } },
              driver: { select: { user: { select: { name: true } } } },
            },
          },
        },
      }),
      this.prisma.returnRequest.count({ where }),
    ]);
    return paginate(data, total, pagination);
  }

  async resolveReturnRequest(id: string, adminId: string, status: 'APPROVED' | 'REJECTED') {
    const returnRequest = await this.prisma.returnRequest.findUniqueOrThrow({
      where: { id },
      include: { order: true },
    });

    if (returnRequest.status !== 'PENDING') {
      throw new BadRequestException('Return request is not pending');
    }

    const updated = await this.prisma.returnRequest.update({
      where: { id },
      data: { status, resolvedAt: new Date() },
    });

    if (status === 'APPROVED') {
      const merchant = await this.prisma.merchant.findUniqueOrThrow({
        where: { id: returnRequest.order.merchantId },
        select: { userId: true },
      });

      await this.walletService.debit(
        merchant.userId,
        Number(returnRequest.returnFee),
        WalletTransactionType.RETURN_FEE,
        returnRequest.orderId,
        `Return fee for order ${returnRequest.order.orderNumber ?? returnRequest.orderId}`,
      );
    }

    return updated;
  }
}
