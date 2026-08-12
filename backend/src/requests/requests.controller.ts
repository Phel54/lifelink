import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { VerifiedHospitalGuard } from '../common/guards/verified-hospital.guard';
import { CreateRequestDto } from './dto/create-request.dto';
import { FulfilRequestDto } from './dto/fulfil-request.dto';
import { RequestsService } from './requests.service';

@Controller('requests')
@UseGuards(JwtAuthGuard, RolesGuard)
export class RequestsController {
  constructor(private requests: RequestsService) {}

  @Post()
  @Roles(Role.HOSPITAL)
  @UseGuards(VerifiedHospitalGuard)
  create(@CurrentUser() user: { sub: string }, @Body() dto: CreateRequestDto) {
    return this.requests.create(user.sub, dto);
  }

  @Get('mine')
  @Roles(Role.HOSPITAL)
  mine(@CurrentUser() user: { sub: string }) {
    return this.requests.mine(user.sub);
  }

  @Get(':id')
  @Roles(Role.HOSPITAL, Role.ADMIN)
  detail(@CurrentUser() user: { sub: string; role: string }, @Param('id') id: string) {
    return this.requests.detail(user.sub, user.role, id);
  }

  @Patch(':id/cancel')
  @Roles(Role.HOSPITAL)
  @UseGuards(VerifiedHospitalGuard)
  cancel(@CurrentUser() user: { sub: string }, @Param('id') id: string) {
    return this.requests.cancel(user.sub, id);
  }

  @Patch(':id/fulfil')
  @Roles(Role.HOSPITAL)
  @UseGuards(VerifiedHospitalGuard)
  fulfil(@CurrentUser() user: { sub: string }, @Param('id') id: string, @Body() dto: FulfilRequestDto) {
    return this.requests.fulfil(user.sub, id, dto);
  }
}
