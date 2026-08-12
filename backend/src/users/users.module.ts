import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Role } from '../common/enums';
import { Donation, DonationSchema } from '../requests/donation.schema';
import {
  AdminSchema,
  DonorSchema,
  HospitalSchema,
  User,
  UserSchema,
} from './user.schema';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';

export const UserModelFeature = MongooseModule.forFeature([
  {
    name: User.name,
    schema: UserSchema,
    discriminators: [
      { name: Role.DONOR, schema: DonorSchema },
      { name: Role.HOSPITAL, schema: HospitalSchema },
      { name: Role.ADMIN, schema: AdminSchema },
    ],
  },
]);

@Module({
  imports: [UserModelFeature, MongooseModule.forFeature([{ name: Donation.name, schema: DonationSchema }])],
  controllers: [UsersController],
  providers: [UsersService],
  exports: [UsersService, UserModelFeature],
})
export class UsersModule {}
