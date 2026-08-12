import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../common/enums';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { NotificationsService } from './notifications.service';

class RespondDto {
  @IsIn(['PLEDGE', 'DECLINE'], { message: 'action must be PLEDGE or DECLINE' })
  action: 'PLEDGE' | 'DECLINE';
}

@Controller('notifications')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.DONOR)
export class NotificationsController {
  constructor(private notifications: NotificationsService) {}

  @Get('me')
  inbox(@CurrentUser() user: { sub: string }) {
    return this.notifications.inbox(user.sub);
  }

  @Patch(':id/respond')
  respond(
    @CurrentUser() user: { sub: string },
    @Param('id') id: string,
    @Body() dto: RespondDto,
  ) {
    return this.notifications.respond(user.sub, id, dto.action);
  }
}
