import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role } from '../common/enums';
import { User, UserDocument } from '../users/user.schema';
import { BloodRequest } from '../requests/request.schema';
import { compatibleDonorTypes } from './compatibility';
import { restCutoffDate } from './eligibility';

/**
 * UC9 / FR-M1 — computes the matching donor set for a request:
 * compatible blood type ∧ same region ∧ eligible (available, active,
 * rested ≥ 90 days) — executed as one indexed query (NFR-P1).
 */
@Injectable()
export class MatchingService {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async findMatches(request: Pick<BloodRequest, 'bloodTypeNeeded' | 'region'>) {
    const donorTypes = compatibleDonorTypes(request.bloodTypeNeeded);
    return this.userModel
      .find({
        role: Role.DONOR,
        isActive: true,
        available: true,
        region: request.region,
        bloodType: { $in: donorTypes },
        $or: [{ lastDonationDate: null }, { lastDonationDate: { $lte: restCutoffDate() } }],
      })
      .select('_id name bloodType region')
      .lean();
  }
}
