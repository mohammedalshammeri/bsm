import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { AdminService, CreateRewardTierDto } from './admin.service';
import { ReviewDriverDto } from '../drivers/dto/driver.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { PaginationDto } from '../../common/utils/pagination.util';
import { UserRole, OrderStatus, DriverStatus } from '@prisma/client';
import { IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

class RejectWithdrawalDto {
  @ApiProperty()
  @IsString()
  reason: string;
}

class ResolveComplaintDto {
  @ApiProperty()
  @IsString()
  resolution: string;
}

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN, UserRole.SUPER_ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  getDashboard() {
    return this.adminService.getDashboardStats();
  }

  // Orders
  @Get('orders')
  @ApiOperation({ summary: 'Get all orders' })
  @ApiQuery({ name: 'status', enum: OrderStatus, required: false })
  @ApiQuery({ name: 'search', required: false })
  @ApiQuery({ name: 'merchantId', required: false })
  @ApiQuery({ name: 'driverId', required: false })
  getOrders(
    @Query() pagination: PaginationDto,
    @Query('status') status?: OrderStatus,
    @Query('search') search?: string,
    @Query('merchantId') merchantId?: string,
    @Query('driverId') driverId?: string,
  ) {
    return this.adminService.getOrders(pagination, { status, search, merchantId, driverId });
  }

  // Drivers
  @Get('drivers')
  @ApiOperation({ summary: 'Get all drivers' })
  @ApiQuery({ name: 'status', enum: DriverStatus, required: false })
  @ApiQuery({ name: 'search', required: false })
  getDrivers(
    @Query() pagination: PaginationDto,
    @Query('status') status?: DriverStatus,
    @Query('search') search?: string,
  ) {
    return this.adminService.getDrivers(pagination, { status, search });
  }

  @Patch('drivers/:id/review')
  @ApiOperation({ summary: 'Approve/reject/suspend driver' })
  reviewDriver(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ReviewDriverDto,
  ) {
    return this.adminService.reviewDriver(id, user.id, dto);
  }

  // Merchants
  @Get('merchants')
  @ApiOperation({ summary: 'Get all merchants' })
  getMerchants(@Query() pagination: PaginationDto, @Query('search') search?: string) {
    return this.adminService.getMerchants(pagination, { search });
  }

  @Patch('merchants/:id/toggle-status')
  @ApiOperation({ summary: 'Activate/deactivate merchant' })
  toggleMerchant(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.toggleMerchantStatus(id);
  }

  // Withdrawals
  @Get('withdrawals')
  @ApiOperation({ summary: 'Get all withdrawal requests' })
  getWithdrawals(@Query() pagination: PaginationDto, @Query('status') status?: string) {
    return this.adminService.getWithdrawals(pagination, status);
  }

  @Patch('withdrawals/:id/approve')
  @ApiOperation({ summary: 'Approve withdrawal request' })
  approveWithdrawal(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.approveWithdrawal(id, user.id);
  }

  @Patch('withdrawals/:id/reject')
  @ApiOperation({ summary: 'Reject withdrawal request' })
  rejectWithdrawal(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RejectWithdrawalDto,
  ) {
    return this.adminService.rejectWithdrawal(id, user.id, dto.reason);
  }

  @Patch('withdrawals/:id/mark-paid')
  @ApiOperation({ summary: 'Mark withdrawal as paid' })
  markWithdrawalPaid(@CurrentUser() user: any, @Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.markWithdrawalPaid(id, user.id);
  }

  // Admin Users
  @Get('users')
  @Roles(UserRole.SUPER_ADMIN)
  getAdminUsers(@Query() pagination: PaginationDto) {
    return this.adminService.getAdminUsers(pagination);
  }

  // Audit Logs
  @Get('audit-logs')
  @ApiOperation({ summary: 'Get audit logs' })
  getAuditLogs(@Query() pagination: PaginationDto) {
    return this.adminService.getAuditLogs(pagination);
  }

  // Complaints
  @Get('complaints')
  @ApiOperation({ summary: 'Get all complaints' })
  getComplaints(@Query() pagination: PaginationDto, @Query('status') status?: string) {
    return this.adminService.getComplaints(pagination, status);
  }

  @Patch('complaints/:id/resolve')
  @ApiOperation({ summary: 'Resolve a complaint' })
  resolveComplaint(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ResolveComplaintDto,
  ) {
    return this.adminService.resolveComplaint(id, user.id, dto.resolution);
  }

  // Live Drivers
  @Get('drivers/live')
  @ApiOperation({ summary: 'Get all currently active/live drivers with location' })
  getLiveDrivers() {
    return this.adminService.getLiveDrivers();
  }

  // Reward Tiers
  @Get('rewards')
  @ApiOperation({ summary: 'List all reward tiers' })
  getRewardTiers(@Query() pagination: PaginationDto) {
    return this.adminService.getRewardTiers(pagination);
  }

  @Post('rewards')
  @ApiOperation({ summary: 'Create a new reward tier' })
  createRewardTier(@Body() dto: CreateRewardTierDto) {
    return this.adminService.createRewardTier(dto);
  }

  @Patch('rewards/:id')
  @ApiOperation({ summary: 'Update a reward tier' })
  updateRewardTier(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: Partial<CreateRewardTierDto>,
  ) {
    return this.adminService.updateRewardTier(id, dto);
  }

  @Delete('rewards/:id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete a reward tier' })
  deleteRewardTier(@Param('id', ParseUUIDPipe) id: string) {
    return this.adminService.deleteRewardTier(id);
  }

  // Return Requests
  @Get('return-requests')
  @ApiOperation({ summary: 'List all return requests' })
  @ApiQuery({ name: 'status', required: false })
  getReturnRequests(@Query() pagination: PaginationDto, @Query('status') status?: string) {
    return this.adminService.getReturnRequests(pagination, status);
  }

  @Patch('return-requests/:id/resolve')
  @ApiOperation({ summary: 'Approve or reject a return request' })
  resolveReturnRequest(
    @CurrentUser() user: any,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() body: { status: 'APPROVED' | 'REJECTED' },
  ) {
    return this.adminService.resolveReturnRequest(id, user.id, body.status);
  }
}
