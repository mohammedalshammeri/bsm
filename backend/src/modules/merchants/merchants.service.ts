import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { generateApiKey } from '../../common/utils/generators.util';
import { UpdateMerchantProfileDto, UpdateWebhookDto } from './dto/merchant.dto';
import { paginate, PaginationDto } from '../../common/utils/pagination.util';
import * as crypto from 'crypto';

@Injectable()
export class MerchantsService {
  constructor(private prisma: PrismaService) {}

  async getProfile(userId: string) {
    const merchant = await this.prisma.merchant.findUnique({
      where: { userId },
      include: {
        user: { select: { id: true, name: true, phone: true, email: true, wallet: { select: { availableBalance: true, pendingBalance: true, codBalance: true } } } },
      },
    });
    if (!merchant) throw new NotFoundException('Merchant profile not found');
    return merchant;
  }

  async updateProfile(userId: string, dto: UpdateMerchantProfileDto) {
    const merchant = await this.prisma.merchant.findUniqueOrThrow({ where: { userId } });
    return this.prisma.merchant.update({
      where: { id: merchant.id },
      data: dto,
    });
  }

  async regenerateApiKey(userId: string) {
    const merchant = await this.prisma.merchant.findUniqueOrThrow({ where: { userId } });
    const apiKey = generateApiKey();
    await this.prisma.merchant.update({ where: { id: merchant.id }, data: { apiKey } });
    return { apiKey };
  }

  async updateWebhook(userId: string, dto: UpdateWebhookDto) {
    const merchant = await this.prisma.merchant.findUniqueOrThrow({ where: { userId } });
    const updateData: Record<string, string> = {};
    if (dto.webhookUrl) updateData['webhookUrl'] = dto.webhookUrl;
    if (dto.webhookSecret) {
      updateData['webhookSecret'] = crypto
        .createHash('sha256')
        .update(dto.webhookSecret)
        .digest('hex');
    }
    return this.prisma.merchant.update({ where: { id: merchant.id }, data: updateData });
  }

  async getWebhookLogs(userId: string, pagination: PaginationDto) {
    const merchant = await this.prisma.merchant.findUniqueOrThrow({ where: { userId } });
    const [data, total] = await this.prisma.$transaction([
      this.prisma.webhookLog.findMany({
        where: { merchantId: merchant.id },
        orderBy: { createdAt: 'desc' },
        skip: pagination.skip,
        take: pagination.limit,
      }),
      this.prisma.webhookLog.count({ where: { merchantId: merchant.id } }),
    ]);
    return paginate(data, total, pagination);
  }

  async getStats(userId: string) {
    const merchant = await this.prisma.merchant.findUniqueOrThrow({ where: { userId } });

    const [total, delivered, failed, pendingOrders] = await this.prisma.$transaction([
      this.prisma.order.count({ where: { merchantId: merchant.id } }),
      this.prisma.order.count({ where: { merchantId: merchant.id, status: 'DELIVERED' } }),
      this.prisma.order.count({ where: { merchantId: merchant.id, status: 'FAILED_DELIVERY' } }),
      this.prisma.order.count({
        where: { merchantId: merchant.id, status: { in: ['PENDING', 'ASSIGNED', 'ACCEPTED', 'PICKED_UP', 'IN_TRANSIT'] } },
      }),
    ]);

    return { total, delivered, failed, pendingOrders };
  }

  async getRecipientProfile(phone: string) {
    const profile = await this.prisma.recipientProfile.findUnique({ where: { phone } });
    if (!profile) {
      return {
        phone,
        totalOrders: 0,
        successfulOrders: 0,
        failedOrders: 0,
        rejectedOrders: 0,
        reliabilityScore: null,
        isBlacklisted: false,
        blacklistReason: null,
        lastOrderAt: null,
        newRecipient: true,
      };
    }
    return profile;
  }
}
