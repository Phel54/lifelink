import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { NotificationStatus, RequestStatus, Role, VerificationStatus } from '../common/enums';
import { Notification, NotificationDocument } from '../notifications/notification.schema';
import { Donation, DonationDocument } from '../requests/donation.schema';
import { BloodRequest, BloodRequestDocument } from '../requests/request.schema';
import { User, UserDocument } from '../users/user.schema';

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(BloodRequest.name) private requestModel: Model<BloodRequestDocument>,
    @InjectModel(Notification.name) private notifModel: Model<NotificationDocument>,
    @InjectModel(Donation.name) private donationModel: Model<DonationDocument>,
  ) {}

  /** UC11 / FR-X1 — hospitals by verification status. */
  async hospitals(status?: string) {
    const filter: any = { role: Role.HOSPITAL };
    if (status) {
      if (!Object.values(VerificationStatus).includes(status as VerificationStatus)) {
        throw new BadRequestException('status must be PENDING, APPROVED or REJECTED');
      }
      filter.verification = status;
    }
    return this.userModel.find(filter).select('-passwordHash').sort({ createdAt: -1 }).lean();
  }

  /**
   * UC11 / FR-X1 — full profile for one hospital: its details, every request it
   * has posted, and the pledge/donation activity those requests generated.
   * Backs the admin "view hospital" screen.
   */
  async hospitalDetail(id: string) {
    if (!isValidObjectId(id)) throw new NotFoundException('Hospital not found');

    const hospital = await this.userModel
      .findOne({ _id: id, role: Role.HOSPITAL })
      .select('-passwordHash')
      .lean();
    if (!hospital) throw new NotFoundException('Hospital not found');

    const requests = await this.requestModel
      .find({ hospitalId: hospital._id })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const requestIds = requests.map((r) => r._id);
    const [pledges, donations] = await Promise.all([
      this.notifModel.countDocuments({
        requestId: { $in: requestIds },
        status: NotificationStatus.PLEDGED,
      }),
      this.donationModel.countDocuments({ requestId: { $in: requestIds } }),
    ]);

    const now = new Date();
    const openRequests = requests.filter(
      (r) =>
        [RequestStatus.OPEN, RequestStatus.PARTIALLY_PLEDGED].includes(r.status) &&
        new Date(r.neededBy) >= now,
    ).length;

    return {
      hospital,
      requests,
      stats: { totalRequests: requests.length, openRequests, pledges, donations },
    };
  }

  async verifyHospital(id: string, action: 'APPROVE' | 'REJECT') {
    const hospital: any = await this.userModel.findOne({ _id: id, role: Role.HOSPITAL });
    if (!hospital) throw new NotFoundException('Hospital not found');
    hospital.verification = action === 'APPROVE' ? VerificationStatus.APPROVED : VerificationStatus.REJECTED;
    await hospital.save();
    return { message: `Hospital ${action.toLowerCase()}d` };
  }

  /** UC12 / FR-X2 — list/search users. */
  async users(q?: string, role?: string) {
    const filter: any = {};
    if (role) filter.role = role;
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'); // escaped — NoSQL-injection safe
      filter.$or = [{ name: rx }, { email: rx }, { hospitalName: rx }];
    }
    return this.userModel.find(filter).select('-passwordHash').sort({ createdAt: -1 }).limit(200).lean();
  }

  async setUserStatus(id: string, isActive: boolean) {
    const user = await this.userModel.findById(id);
    if (!user) throw new NotFoundException('User not found');
    if (user.role === Role.ADMIN) throw new BadRequestException('Admin accounts cannot be deactivated here');
    user.isActive = isActive;
    await user.save();
    return { message: `User ${isActive ? 'reactivated' : 'deactivated'}` };
  }

  /** UC13 / FR-X3 — dashboard statistics. */
  async stats() {
    const [donorsByType, totals, requestsByStatus, pledgeCount, donationCount] = await Promise.all([
      this.userModel.aggregate([
        { $match: { role: Role.DONOR, isActive: true } },
        { $group: { _id: '$bloodType', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      Promise.all([
        this.userModel.countDocuments({ role: Role.DONOR, isActive: true }),
        this.userModel.countDocuments({ role: Role.HOSPITAL }),
        this.userModel.countDocuments({ role: Role.HOSPITAL, verification: VerificationStatus.PENDING }),
      ]),
      this.requestModel.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      this.notifModel.countDocuments({ status: NotificationStatus.PLEDGED }),
      this.donationModel.countDocuments(),
    ]);

    const now = new Date();
    const openCount = await this.requestModel.countDocuments({
      status: { $in: [RequestStatus.OPEN, RequestStatus.PARTIALLY_PLEDGED] },
      neededBy: { $gte: now },
    });

    return {
      donors: totals[0],
      hospitals: totals[1],
      pendingHospitalVerifications: totals[2],
      openRequests: openCount,
      totalPledges: pledgeCount,
      totalDonations: donationCount,
      donorsByBloodType: Object.fromEntries(donorsByType.map((d: any) => [d._id, d.count])),
      requestsByStatus: Object.fromEntries(requestsByStatus.map((r: any) => [r._id, r.count])),
    };
  }

  /** UC13 / FR-X4 — all requests across hospitals. */
  async allRequests() {
    return this.requestModel
      .find()
      .sort({ createdAt: -1 })
      .limit(200)
      .populate('hospitalId', 'hospitalName region')
      .lean();
  }
}
