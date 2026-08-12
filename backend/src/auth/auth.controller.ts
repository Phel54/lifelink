import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDonorDto } from './dto/register-donor.dto';
import { RegisterHospitalDto } from './dto/register-hospital.dto';

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  /** UC1 — FR-A1 */
  @Post('register/donor')
  registerDonor(@Body() dto: RegisterDonorDto) {
    return this.auth.registerDonor(dto);
  }

  /** UC2 — FR-A2 */
  @Post('register/hospital')
  registerHospital(@Body() dto: RegisterHospitalDto) {
    return this.auth.registerHospital(dto);
  }

  /** UC3 — FR-A3 */
  @Post('login')
  @HttpCode(200)
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }
}
