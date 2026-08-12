import {
  IsBoolean,
  IsDateString,
  IsEmail,
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from 'class-validator';
import { BloodType, REGIONS } from '../../common/enums';

/** FR-A1 / FR-A6 — donor registration, ≤ 10 fields (FR-D1). */
export class RegisterDonorDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @IsEmail()
  email: string;

  @IsString()
  @MinLength(8, { message: 'Password must be at least 8 characters' })
  @MaxLength(72)
  password: string;

  @IsString()
  @Matches(/^[0-9+\-\s()]{7,20}$/, { message: 'Enter a valid phone number' })
  phone: string;

  @IsEnum(BloodType, { message: 'Blood type must be one of A+, A-, B+, B-, AB+, AB-, O+, O-' })
  bloodType: BloodType;

  @IsIn(REGIONS as unknown as string[], { message: 'Select a valid region' })
  region: string;

  @IsOptional()
  @IsDateString({}, { message: 'Last donation date must be a valid date' })
  lastDonationDate?: string;

  @IsOptional()
  @IsBoolean()
  available?: boolean;
}
