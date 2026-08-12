import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role } from '../common/enums';
import { evaluateEligibility } from '../matching/eligibility';
import { Donation, DonationDocument } from '../requests/donation.schema';
import { User, UserDocument } from './user.schema';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Donation.name) private donationModel: Model<DonationDocument>,
  ) {}

  /** UC4 — profile + server-computed eligibility (FR-D3). */
  async getMe(userId: string) {
    const user = await this.userModel.findById(userId).lean();
    if (!user) throw new NotFoundException('User not found');
    const { passwordHash, ...safe } = user as any;
    if (user.role === Role.DONOR) {
      const d = user as any;
      return {
        ...safe,
        eligibility: evaluateEligibility({
          isActive: d.isActive,
          available: d.available,
          lastDonationDate: d.lastDonationDate ? new Date(d.lastDonationDate) : null,
        }),
      };
    }
    return safe;
  }

  async updateMe(userId: string, dto: UpdateProfileDto) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    if (dto.name !== undefined) user.name = dto.name;
    if (dto.phone !== undefined) user.phone = dto.phone;
    if (dto.region !== undefined) user.region = dto.region;

    if (user.role === Role.DONOR) {
      const donor = user as any;
      if (dto.available !== undefined) donor.available = dto.available;
      if (dto.lastDonationDate !== undefined) {
        const d = new Date(dto.lastDonationDate);
        if (d > new Date()) throw new BadRequestException('Last donation date cannot be in the future');
        donor.lastDonationDate = d;
      }
    } else if (dto.available !== undefined || dto.lastDonationDate !== undefined) {
      throw new BadRequestException('Only donors can set availability or donation dates');
    }

    await user.save();
    return this.getMe(userId);
  }

  /** UC14 — FR-D5 soft delete; removes the donor from all future matching. */
  async deactivateMe(userId: string) {
    const user = await this.userModel.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    user.isActive = false;
    await user.save();
    return { message: 'Account deactivated. You will no longer receive donation requests.' };
  }

  /** UC5 — FR-D4 donation history. */
  async myDonations(userId: string) {
    return this.donationModel
      .find({ donorId: userId })
      .sort({ donatedOn: -1 })
      .populate('hospitalId', 'hospitalName region')
      .populate('requestId', 'bloodTypeNeeded urgency')
      .lean();
  }
}
