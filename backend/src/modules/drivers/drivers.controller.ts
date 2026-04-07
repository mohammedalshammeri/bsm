import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { DriversService } from './drivers.service';
import {
  UpdateDriverProfileDto,
  UpdateLocationDto,
  ToggleAvailabilityDto,
  UploadDocumentDto,
  RateDriverDto,
  CollectPaymentDto,
} from './dto/driver.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/utils/pagination.util';
import { UserRole, DriverStatus } from '@prisma/client';

@ApiTags('Drivers')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class DriversController {
  constructor(private driversService: DriversService) {}

  @Get('drivers/me')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get my driver profile' })
  getMyProfile(@CurrentUser() user: any) {
    return this.driversService.getMyProfile(user.id);
  }

  @Patch('drivers/me')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver profile' })
  updateProfile(@CurrentUser() user: any, @Body() dto: UpdateDriverProfileDto) {
    return this.driversService.updateProfile(user.id, dto);
  }

  @Post('drivers/me/location')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Update driver GPS location' })
  updateLocation(@CurrentUser() user: any, @Body() dto: UpdateLocationDto) {
    return this.driversService.updateLocation(user.id, dto);
  }

  @Post('drivers/me/availability')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Toggle driver availability' })
  toggleAvailability(@CurrentUser() user: any, @Body() dto: ToggleAvailabilityDto) {
    return this.driversService.toggleAvailability(user.id, dto);
  }

  @Post('drivers/me/documents')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Upload a driver document' })
  uploadDocument(@CurrentUser() user: any, @Body() dto: UploadDocumentDto) {
    return this.driversService.uploadDocument(user.id, dto);
  }

  @Get('drivers/me/current-order')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get current active order' })
  getCurrentOrder(@CurrentUser() user: any) {
    return this.driversService.getCurrentOrder(user.id);
  }

  @Get('drivers/me/earnings')
  @Roles(UserRole.DRIVER)
  @ApiOperation({ summary: 'Get driver earnings history' })
  getEarnings(@CurrentUser() user: any, @Query() pagination: PaginationDto) {
    return this.driversService.getEarnings(user.id, pagination);
  }

  @Post('orders/:orderId/rate-driver')
  @Roles(UserRole.MERCHANT)
  @ApiOperation({ summary: 'Rate driver after delivery' })
  rateDriver(
    @CurrentUser() user: any,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: RateDriverDto,
  ) {
    return this.driversService.rateDriver(orderId, user.merchant.id, dto);
  }

  @Post('drivers/orders/:orderId/collect-payment')
  @Roles(UserRole.DRIVER)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Driver collects payment via SoftPOS (Geidea NFC / QR / Cash)' })
  collectPayment(
    @CurrentUser() user: any,
    @Param('orderId', ParseUUIDPipe) orderId: string,
    @Body() dto: CollectPaymentDto,
  ) {
    return this.driversService.collectPayment(user.id, orderId, dto);
  }
}
