import { IsEmail, IsIn, IsNotEmpty, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { REGIONS } from '../../common/enums';

/** FR-A2 — hospital registration; account starts PENDING verification. */
export class RegisterHospitalDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  hospitalName: string;

  /** Contact person's name. */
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

  @IsIn(REGIONS as unknown as string[], { message: 'Select a valid region' })
  region: string;
}
