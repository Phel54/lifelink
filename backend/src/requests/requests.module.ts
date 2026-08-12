import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { VerifiedHospitalGuard } from '../common/guards/verified-hospital.guard';
import { MatchingModule } from '../matching/matching.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { UsersModule } from '../users/users.module';
import { Donation, DonationSchema } from './donation.schema';
import { BloodRequest, BloodRequestSchema } from './request.schema';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: BloodRequest.name, schema: BloodRequestSchema },
      { name: Donation.name, schema: DonationSchema },
    ]),
    UsersModule,
    MatchingModule,
    NotificationsModule,
  ],
  controllers: [RequestsController],
  providers: [RequestsService, VerifiedHospitalGuard],
  exports: [RequestsService],
})
export class RequestsModule {}
