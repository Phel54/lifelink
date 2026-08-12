import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { BloodRequest, BloodRequestSchema } from '../requests/request.schema';
import { InAppChannel } from './notification-channel';
import { Notification, NotificationSchema } from './notification.schema';
import { NotificationsController } from './notifications.controller';
import { NOTIFICATION_CHANNEL, NotificationsService } from './notifications.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Notification.name, schema: NotificationSchema },
      { name: BloodRequest.name, schema: BloodRequestSchema },
    ]),
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService, { provide: NOTIFICATION_CHANNEL, useClass: InAppChannel }],
  exports: [NotificationsService],
})
export class NotificationsModule {}
