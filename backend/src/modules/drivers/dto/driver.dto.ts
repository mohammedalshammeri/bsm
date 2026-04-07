import {
  IsString,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsNumber,
  IsLatitude,
  IsLongitude,
  IsDateString,
  Min,
  Max,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod, VehicleType } from '@prisma/client';

export class UpdateDriverProfileDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  vehiclePlate?: string;

  @ApiPropertyOptional({ enum: VehicleType })
  @IsOptional()
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  vehicleModel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  vehicleColor?: string;
}

export class UpdateLocationDto {
  @ApiProperty()
  @IsLatitude()
  lat: number;

  @ApiProperty()
  @IsLongitude()
  lng: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  heading?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  speed?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  accuracy?: number;
}

export class ToggleAvailabilityDto {
  @ApiProperty()
  @IsBoolean()
  available: boolean;
}

export class UploadDocumentDto {
  @ApiProperty({ description: 'Document type: ID_FRONT | ID_BACK | LICENSE_FRONT | LICENSE_BACK | VEHICLE_REGISTRATION | CRIMINAL_RECORD | PROFILE_PHOTO | GUARANTOR_ID' })
  @IsString()
  type: string;

  @ApiProperty({ description: 'URL of the uploaded file (from file storage)' })
  @IsString()
  url: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsDateString()
  expiresAt?: string;
}

export class ReviewDriverDto {
  @ApiProperty({ enum: ['APPROVED', 'REJECTED', 'SUSPENDED'] })
  @IsEnum(['APPROVED', 'REJECTED', 'SUSPENDED'])
  status: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class RateDriverDto {
  @ApiProperty({ minimum: 1, maximum: 5 })
  @IsNumber()
  rating: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  comment?: string;
}

export class CollectPaymentDto {
  @ApiProperty({ enum: ['CASH', 'CARD_ON_DELIVERY'], description: 'CASH = كاش, CARD_ON_DELIVERY = بطاقة عبر SoftPOS' })
  @IsEnum(['CASH', 'CARD_ON_DELIVERY'])
  method: 'CASH' | 'CARD_ON_DELIVERY';

  @ApiProperty({ description: 'المبلغ المحصّل' })
  @IsNumber()
  @Min(0)
  amountCollected: number;

  @ApiPropertyOptional({ description: 'رقم المرجع من Geidea Terminal (للبطاقة فقط)' })
  @IsOptional()
  @IsString()
  geideaReference?: string;

  @ApiPropertyOptional({ description: 'طريقة القراءة: NFC | QR | SWIPE' })
  @IsOptional()
  @IsEnum(['NFC', 'QR', 'SWIPE'])
  tapMethod?: 'NFC' | 'QR' | 'SWIPE';
}
