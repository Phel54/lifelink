import { IsDateString, IsEnum, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { BloodType, REGIONS, Urgency } from '../../common/enums';

/** FR-R1 / FR-R2 — blood request creation. */
export class CreateRequestDto {
  @IsEnum(BloodType, { message: 'Blood type must be one of A+, A-, B+, B-, AB+, AB-, O+, O-' })
  bloodTypeNeeded: BloodType;

  @IsInt()
  @Min(1, { message: 'At least 1 unit' })
  @Max(20, { message: 'At most 20 units per request' })
  units: number;

  @IsEnum(Urgency, { message: 'Urgency must be CRITICAL, URGENT or ROUTINE' })
  urgency: Urgency;

  /** Defaults to the hospital's own region when omitted. */
  @IsOptional()
  @IsIn(REGIONS as unknown as string[], { message: 'Select a valid region' })
  region?: string;

  @IsDateString({}, { message: 'needed-by must be a valid date' })
  neededBy: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}
