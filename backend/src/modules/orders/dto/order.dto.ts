import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsOptional,
  IsBoolean,
  IsDateString,
  Min,
  IsInt,
  IsPositive,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryType, PaymentMethod } from '@prisma/client';
import { Type } from 'class-transformer';

export class CreateOrderDto {
  // Pickup
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  pickupName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  pickupPhone: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  pickupAddressLine: string;

  @ApiProperty()
  @IsNumber()
  pickupLat: number;

  @ApiProperty()
  @IsNumber()
  pickupLng: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pickupNotes?: string;

  // Dropoff
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recipientName: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  recipientPhone: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  dropoffAddressLine: string;

  @ApiProperty()
  @IsNumber()
  dropoffLat: number;

  @ApiProperty()
  @IsNumber()
  dropoffLng: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  dropoffNotes?: string;

  // Order details
  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiProperty({ enum: PaymentMethod })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  packageDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  packageWeight?: number;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @IsInt()
  @IsPositive()
  packageCount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isCOD?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  codAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}

export class PricingQuoteDto {
  @ApiProperty()
  @IsNumber()
  pickupLat: number;

  @ApiProperty()
  @IsNumber()
  pickupLng: number;

  @ApiProperty()
  @IsNumber()
  dropoffLat: number;

  @ApiProperty()
  @IsNumber()
  dropoffLng: number;

  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;
}

export class AssignDriverDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  driverId: string;
}

export class CancelOrderDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  reason: string;
}

export class DeliverOrderDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  deliveredToName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  proofImageUrl?: string;
}
