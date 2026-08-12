import { IsEmail, IsString, MinLength } from 'class-validator';

/** FR-A3 — login. */
export class LoginDto {
  @IsEmail()
  email: string;

  @IsString()
  @MinLength(1)
  password: string;
}
