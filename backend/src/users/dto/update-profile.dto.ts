import { IsBoolean, IsDateString, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { REGIONS } from '../../common/enums';

/** FR-D2 — editable donor/hospital profile fields. Blood type is intentionally NOT editable post-registration. */
export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9+\-\s()]{7,20}$/, { message: 'Enter a valid phone number' })
  phone?: string;

  @IsOptional()
  @IsIn(REGIONS as unknown as string[], { message: 'Select a valid region' })
  region?: string;

  @IsOptional()
  @IsBoolean()
  available?: boolean;

  @IsOptional()
  @IsDateString({}, { message: 'Last donation date must be a valid date' })
  lastDonationDate?: string;
}
