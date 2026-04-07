import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { OrdersService } from './orders.service';
import {
  CreateOrderDto,
  PricingQuoteDto,
  CancelOrderDto,
  DeliverOrderDto,
} from './dto/order.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { PaginationDto } from '../../common/utils/pagination.util';
import { UserRole, OrderStatus, DeliveryType } from '@prisma/client';
import type { Request } from 'express';

@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrdersController {
  constructor(private ordersService: OrdersService) {}

  @Public()
  @Get('track/:orderNumber')
  @ApiOperation({ summary: 'Track order by order number (public)' })
  trackOrder(@Param('orderNumber') orderNumber: string) {
    return this.ordersService.findByTracking(orderNumber);
  }

  @Post('quote')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.MERCHANT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Get pricing quote before creating order' })
  getQuote(@Body() dto: PricingQuoteDto) {
    return this.ordersService.getQuote(dto);
  }

  @Post()
  @Roles(UserRole.MERCHANT, UserRole.ADMIN)
  @ApiOperation({ summary: 'Create a new order' })
  create(
    @CurrentUser() user: any,
    @Body() dto: CreateOrderDto,
    @Req() req: Request,
  ) {
    return this.ordersService.create(user.merchant.id, dto, req.ip);
  }

  @Get()
  @ApiOperation({ summary: 'Get orders list' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'deliveryType', enum: DeliveryType, required: false })
  @ApiQuery({ name: 'search', required: false })
  findAll(
    @CurrentUser() user: any,
    @Query() pagination: PaginationDto,
    @Query('status') status?: OrderStatus,
    @Query('deliveryType') deliveryType?: DeliveryType,
    @Query('search') search?: string,
  ) {
    const filters: Record<string, unknown> = { status, deliveryType, search };

    if (user.role === UserRole.MERCHANT) {
      filters['merchantId'] = user.merchant.id;
    } else if (user.role === UserRole.DRIVER) {
      filters['driverId'] = user.driver.id;
    }

    return this.ordersService.findAll(filters as any, pagination);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order details' })
  findOne(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.findOne(
      id,
      user.merchant?.id ?? user.driver?.id,
      user.role,
    );
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an order' })
  cancel(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CancelOrderDto,
  ) {
    return this.ordersService.cancel(id, user.merchant?.id ?? user.id, user.role, dto);
  }

  // Driver actions
  @Post(':id/accept')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver accepts order' })
  accept(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.driverAccept(id, user.driver.id);
  }

  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver rejects order' })
  reject(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { reason: string },
  ) {
    return this.ordersService.driverReject(id, user.driver.id, body.reason);
  }

  @Post(':id/arrive-pickup')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver arrived at pickup' })
  arrivePickup(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.driverArrivePickup(id, user.driver.id);
  }

  @Post(':id/pickup')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver picked up package' })
  pickup(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.driverPickup(id, user.driver.id);
  }

  @Post(':id/arrive-dropoff')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver arrived at dropoff' })
  arriveDropoff(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.ordersService.driverArriveDropoff(id, user.driver.id);
  }

  @Post(':id/deliver')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver delivered the order' })
  deliver(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: DeliverOrderDto,
  ) {
    return this.ordersService.driverDeliver(id, user.driver.id, dto);
  }

  @Post(':id/fail-delivery')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Driver failed to deliver' })
  failDelivery(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { reason: string },
  ) {
    return this.ordersService.driverFailDelivery(id, user.driver.id, body.reason);
  }

  @Post(':id/request-return')
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.MERCHANT)
  @ApiOperation({ summary: 'Merchant requests a return for a delivered/failed order' })
  requestReturn(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { reason: string },
  ) {
    return this.ordersService.requestReturn(id, user.merchant.id, body.reason);
  }
}
