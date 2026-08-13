import { Body, Controller, Get, Param, Patch, Query, UseGuards } from '@nestjs/common';
import { IsBoolean, IsIn } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { AdminService } from './admin.service';

class VerifyHospitalDto {
  @IsIn(['APPROVE', 'REJECT'], { message: 'action must be APPROVE or REJECT' })
  action: 'APPROVE' | 'REJECT';
}

class SetUserStatusDto {
  @IsBoolean()
  isActive: boolean;
}

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.ADMIN)
export class AdminController {
  constructor(private admin: AdminService) {}

  @Get('hospitals')
  hospitals(@Query('status') status?: string) {
    return this.admin.hospitals(status);
  }

  @Get('hospitals/:id')
  hospitalDetail(@Param('id') id: string) {
    return this.admin.hospitalDetail(id);
  }

  @Patch('hospitals/:id/verify')
  verify(@Param('id') id: string, @Body() dto: VerifyHospitalDto) {
    return this.admin.verifyHospital(id, dto.action);
  }

  @Get('users')
  users(@Query('q') q?: string, @Query('role') role?: string) {
    return this.admin.users(q, role);
  }

  @Patch('users/:id/status')
  setStatus(@Param('id') id: string, @Body() dto: SetUserStatusDto) {
    return this.admin.setUserStatus(id, dto.isActive);
  }

  @Get('stats')
  stats() {
    return this.admin.stats();
  }

  @Get('requests')
  allRequests() {
    return this.admin.allRequests();
  }
}
