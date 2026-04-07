import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { PricingService } from './pricing.service';
import {
  CreateZoneDto,
  CreatePricingRuleDto,
  CreateSurgePricingDto,
  CreateCommissionRuleDto,
} from './dto/pricing.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { UserRole } from '@prisma/client';

@ApiTags('Pricing')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('admin/pricing')
export class PricingController {
  constructor(private pricingService: PricingService) {}

  // Zones
  @Public()
  @Get('zones')
  getZones() {
    return this.pricingService.findAllZones();
  }

  @Post('zones')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createZone(@Body() dto: CreateZoneDto) {
    return this.pricingService.createZone(dto);
  }

  @Patch('zones/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateZone(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateZoneDto) {
    return this.pricingService.updateZone(id, dto);
  }

  @Delete('zones/:id')
  @Roles(UserRole.SUPER_ADMIN)
  deleteZone(@Param('id', ParseUUIDPipe) id: string) {
    return this.pricingService.deleteZone(id);
  }

  // Pricing Rules
  @Post('rules')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createRule(@Body() dto: CreatePricingRuleDto) {
    return this.pricingService.createPricingRule(dto);
  }

  @Patch('rules/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateRule(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreatePricingRuleDto) {
    return this.pricingService.updatePricingRule(id, dto);
  }

  @Delete('rules/:id')
  @Roles(UserRole.SUPER_ADMIN)
  deleteRule(@Param('id', ParseUUIDPipe) id: string) {
    return this.pricingService.deletePricingRule(id);
  }

  // Surge Pricing
  @Get('surge')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getSurge() {
    return this.pricingService.findAllSurgePricing();
  }

  @Post('surge')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  createSurge(@Body() dto: CreateSurgePricingDto) {
    return this.pricingService.createSurgePricing(dto);
  }

  @Patch('surge/:id')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  updateSurge(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateSurgePricingDto) {
    return this.pricingService.updateSurgePricing(id, dto);
  }

  @Delete('surge/:id')
  @Roles(UserRole.SUPER_ADMIN)
  deleteSurge(@Param('id', ParseUUIDPipe) id: string) {
    return this.pricingService.deleteSurgePricing(id);
  }

  // Commission
  @Get('commission')
  @Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
  getCommission() {
    return this.pricingService.findAllCommissionRules();
  }

  @Post('commission')
  @Roles(UserRole.SUPER_ADMIN)
  createCommission(@Body() dto: CreateCommissionRuleDto) {
    return this.pricingService.createCommissionRule(dto);
  }

  @Patch('commission/:id')
  @Roles(UserRole.SUPER_ADMIN)
  updateCommission(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CreateCommissionRuleDto) {
    return this.pricingService.updateCommissionRule(id, dto);
  }
}
