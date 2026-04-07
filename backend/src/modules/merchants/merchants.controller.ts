import { Controller, Get, Patch, Post, Body, Query, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { MerchantsService } from './merchants.service';
import { UpdateMerchantProfileDto, UpdateWebhookDto } from './dto/merchant.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/utils/pagination.util';
import { UserRole } from '@prisma/client';

@ApiTags('Merchant')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.MERCHANT)
@Controller('merchant')
export class MerchantsController {
  constructor(private merchantsService: MerchantsService) {}

  @Get('profile')
  getProfile(@CurrentUser() user: any) {
    return this.merchantsService.getProfile(user.id);
  }

  @Patch('profile')
  updateProfile(@CurrentUser() user: any, @Body() dto: UpdateMerchantProfileDto) {
    return this.merchantsService.updateProfile(user.id, dto);
  }

  @Get('stats')
  getStats(@CurrentUser() user: any) {
    return this.merchantsService.getStats(user.id);
  }

  @Post('api-key/regenerate')
  regenerateApiKey(@CurrentUser() user: any) {
    return this.merchantsService.regenerateApiKey(user.id);
  }

  @Patch('webhook')
  updateWebhook(@CurrentUser() user: any, @Body() dto: UpdateWebhookDto) {
    return this.merchantsService.updateWebhook(user.id, dto);
  }

  @Get('webhook/logs')
  getWebhookLogs(@CurrentUser() user: any, @Query() pagination: PaginationDto) {
    return this.merchantsService.getWebhookLogs(user.id, pagination);
  }

  @Get('recipient/:phone')
  @ApiOperation({ summary: 'Get recipient reliability profile by phone' })
  getRecipientProfile(@Param('phone') phone: string) {
    return this.merchantsService.getRecipientProfile(phone);
  }
}
