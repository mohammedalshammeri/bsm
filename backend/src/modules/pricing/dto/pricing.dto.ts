import {
  IsString,
  IsNumber,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsArray,
  IsInt,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DeliveryType } from '@prisma/client';

export class CreateZoneDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsString()
  nameAr: string;

  @ApiProperty()
  @IsString()
  cityName: string;

  @ApiProperty()
  @IsString()
  cityNameAr: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  country?: string;
}

export class CreatePricingRuleDto {
  @ApiProperty()
  @IsString()
  zoneId: string;

  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  baseFee: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  feePerKm: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  minFee: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  maxFee?: number;
}

export class CreateSurgePricingDto {
  @ApiProperty()
  @IsString()
  name: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  zoneId?: string;

  @ApiPropertyOptional({ enum: DeliveryType })
  @IsOptional()
  @IsEnum(DeliveryType)
  deliveryType?: DeliveryType;

  @ApiProperty()
  @IsNumber()
  @Min(1)
  multiplier: number;

  @ApiProperty({ description: 'HH:MM format e.g. 18:00' })
  @IsString()
  startTime: string;

  @ApiProperty({ description: 'HH:MM format e.g. 22:00' })
  @IsString()
  endTime: string;

  @ApiPropertyOptional({ description: '0=Sun, 1=Mon ... 6=Sat' })
  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  @Min(0, { each: true })
  @Max(6, { each: true })
  daysOfWeek?: number[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateCommissionRuleDto {
  @ApiProperty({ enum: DeliveryType })
  @IsEnum(DeliveryType)
  deliveryType: DeliveryType;

  @ApiProperty({ description: 'Commission percentage 0-100' })
  @IsNumber()
  @Min(0)
  @Max(100)
  percentage: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  fixedAmount?: number;
}
