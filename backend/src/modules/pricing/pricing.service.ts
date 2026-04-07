import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../common/prisma/prisma.service';
import { DeliveryType } from '@prisma/client';
import {
  CreateZoneDto,
  CreatePricingRuleDto,
  CreateSurgePricingDto,
  CreateCommissionRuleDto,
} from './dto/pricing.dto';

@Injectable()
export class PricingService {
  constructor(private prisma: PrismaService) {}

  // Zones
  async createZone(dto: CreateZoneDto) {
    return this.prisma.zone.create({ data: dto });
  }

  async findAllZones() {
    return this.prisma.zone.findMany({
      include: { pricingRules: true },
      orderBy: { name: 'asc' },
    });
  }

  async updateZone(id: string, dto: Partial<CreateZoneDto>) {
    return this.prisma.zone.update({ where: { id }, data: dto });
  }

  async deleteZone(id: string) {
    return this.prisma.zone.delete({ where: { id } });
  }

  // Pricing Rules
  async createPricingRule(dto: CreatePricingRuleDto) {
    return this.prisma.pricingRule.create({ data: dto });
  }

  async updatePricingRule(id: string, dto: Partial<CreatePricingRuleDto>) {
    return this.prisma.pricingRule.update({ where: { id }, data: dto });
  }

  async deletePricingRule(id: string) {
    return this.prisma.pricingRule.delete({ where: { id } });
  }

  // Surge Pricing
  async createSurgePricing(dto: CreateSurgePricingDto) {
    return this.prisma.surgePricing.create({
      data: {
        name: dto.name,
        zoneId: dto.zoneId ?? null,
        deliveryType: dto.deliveryType ?? null,
        multiplier: dto.multiplier,
        startTime: dto.startTime,
        endTime: dto.endTime,
        daysOfWeek: dto.daysOfWeek ?? [],
        isActive: dto.isActive ?? true,
      },
    });
  }

  async findAllSurgePricing() {
    return this.prisma.surgePricing.findMany({
      include: { zone: { select: { name: true } } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async updateSurgePricing(id: string, dto: Partial<CreateSurgePricingDto>) {
    return this.prisma.surgePricing.update({ where: { id }, data: dto });
  }

  async deleteSurgePricing(id: string) {
    return this.prisma.surgePricing.delete({ where: { id } });
  }

  // Commission Rules
  async createCommissionRule(dto: CreateCommissionRuleDto) {
    return this.prisma.commissionRule.create({ data: dto });
  }

  async findAllCommissionRules() {
    return this.prisma.commissionRule.findMany({ orderBy: { deliveryType: 'asc' } });
  }

  async updateCommissionRule(id: string, dto: Partial<CreateCommissionRuleDto>) {
    return this.prisma.commissionRule.update({ where: { id }, data: dto });
  }

  // Smart lookup used by orders.service (exposed for re-use)
  async getActiveSurgeMultiplier(zoneId?: string): Promise<number> {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    const currentDay = now.getDay();

    const surge = await this.prisma.surgePricing.findFirst({
      where: {
        isActive: true,
        OR: [{ zoneId }, { zoneId: null }],
        daysOfWeek: { has: currentDay },
      },
    });

    if (!surge) return 1;
    if (currentTime >= surge.startTime && currentTime <= surge.endTime) {
      return Number(surge.multiplier);
    }
    return 1;
  }

  async getPricingRule(zoneId: string, deliveryType: DeliveryType) {
    const rule = await this.prisma.pricingRule.findUnique({
      where: { zoneId_deliveryType: { zoneId, deliveryType } },
    });
    if (!rule) throw new NotFoundException('No pricing rule found for this zone and delivery type');
    return rule;
  }

  async getCommissionRule(deliveryType: DeliveryType) {
    return this.prisma.commissionRule.findFirst({ where: { deliveryType } });
  }
}
