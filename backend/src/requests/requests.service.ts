import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotificationStatus, RequestStatus, Role } from '../common/enums';
import { MatchingService } from '../matching/matching.service';
import { NotificationsService } from '../notifications/notifications.service';
import { User, UserDocument } from '../users/user.schema';
import { Donation, DonationDocument } from './donation.schema';
import { CreateRequestDto } from './dto/create-request.dto';
import { FulfilRequestDto } from './dto/fulfil-request.dto';
import { BloodRequest, BloodRequestDocument } from './request.schema';

@Injectable()
export class RequestsService {
  constructor(
    @InjectModel(BloodRequest.name) private requestModel: Model<BloodRequestDocument>,
    @InjectModel(Donation.name) private donationModel: Model<DonationDocument>,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    // Donor-only fields (lastDonationDate) live on the DONOR discriminator, so the
    // rest-period update must go through that model — a $set through the base User
    // model is silently dropped by Mongoose strict mode.
    @InjectModel(Role.DONOR) private donorModel: Model<UserDocument>,
    private matching: MatchingService,
    private notifications: NotificationsService,
  ) {}

  /** TD-2 — lazy expiry: present OPEN/PARTIALLY_PLEDGED requests past neededBy as EXPIRED. */
  private effectiveStatus(req: { status: RequestStatus; neededBy: Date }): RequestStatus {
    const active = [RequestStatus.OPEN, RequestStatus.PARTIALLY_PLEDGED].includes(req.status);
    if (active && new Date(req.neededBy) < new Date()) return RequestStatus.EXPIRED;
    return req.status;
  }

  /** UC6 — create request, run matching, dispatch notifications, return match count. */
  async create(hospitalId: string, dto: CreateRequestDto) {
    const neededBy = new Date(dto.neededBy);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (neededBy < today) throw new BadRequestException('needed-by date cannot be in the past');

    const hospital: any = await this.userModel.findById(hospitalId).lean();
    const region = dto.region ?? hospital.region;

    const request = await this.requestModel.create({
      hospitalId: new Types.ObjectId(hospitalId),
      bloodTypeNeeded: dto.bloodTypeNeeded,
      units: dto.units,
      urgency: dto.urgency,
      region,
      neededBy,
      note: dto.note ?? '',
      status: RequestStatus.OPEN,
    });

    const matches = await this.matching.findMatches(request);
    await this.notifications.notifyAll(request._id, matches.map((m) => m._id));

    return {
      request: { ...request.toObject(), status: this.effectiveStatus(request) },
      matchCount: matches.length,
      // FR-M6 — zero-match guidance surfaces immediately.
      ...(matches.length === 0 && {
        hint: 'No eligible compatible donors were found in this region. Consider posting an additional request for a neighbouring region.',
      }),
    };
  }

  /** UC7 — hospital's board with live pledge counts. */
  async mine(hospitalId: string) {
    const requests = await this.requestModel.find({ hospitalId }).sort({ createdAt: -1 }).lean();
    const withCounts = await Promise.all(
      requests.map(async (r) => {
        const pledges = await this.notifications.pledgesForRequest(r._id);
        const matchCount = await this.notifications.matchCount(r._id);
        return { ...r, status: this.effectiveStatus(r), pledgeCount: pledges.length, matchCount };
      }),
    );
    return withCounts;
  }

  /** UC7 — request detail incl. pledged donors' contacts (owner or admin only, NFR-S4). */
  async detail(requesterId: string, requesterRole: string, id: string) {
    const request = await this.requestModel.findById(id).populate('hospitalId', 'hospitalName region').lean();
    if (!request) throw new NotFoundException('Request not found');
    const ownerId = (request.hospitalId as any)?._id?.toString() ?? request.hospitalId.toString();
    if (requesterRole !== 'ADMIN' && ownerId !== requesterId) {
      throw new ForbiddenException('You can only view your own requests');
    }
    const pledges = await this.notifications.pledgesForRequest(request._id);
    const matchCount = await this.notifications.matchCount(request._id);
    const donations = await this.donationModel.find({ requestId: request._id }).lean();
    return {
      ...request,
      status: this.effectiveStatus(request),
      matchCount,
      pledges: pledges.map((p: any) => ({
        notificationId: p._id,
        donor: p.donorId, // name, phone, bloodType, region — revealed because they pledged
        pledgedAt: p.respondedAt,
        donated: donations.some((d) => d.donorId.toString() === p.donorId._id.toString()),
      })),
    };
  }

  /** UC7 / FR-R4 — cancel and withdraw pending notifications. */
  async cancel(hospitalId: string, id: string) {
    const request = await this.ownedActiveRequest(hospitalId, id);
    request.status = RequestStatus.CANCELLED;
    await request.save();
    await this.notifications.withdrawPending(request._id);
    return { message: 'Request cancelled. Pending notifications were withdrawn.' };
  }

  /** UC8 / FR-R5 — record donations, start donors' rest periods, close request. */
  async fulfil(hospitalId: string, id: string, dto: FulfilRequestDto) {
    const request = await this.ownedActiveRequest(hospitalId, id);

    const pledges = await this.notifications.pledgesForRequest(request._id);
    const pledgedIds = new Set(pledges.map((p: any) => p.donorId._id.toString()));
    const invalid = dto.donatedDonorIds.filter((d) => !pledgedIds.has(d));
    if (invalid.length > 0) {
      throw new BadRequestException('Donations can only be recorded for donors who pledged to this request');
    }

    const donatedOn = new Date();
    await this.donationModel.insertMany(
      dto.donatedDonorIds.map((donorId) => ({
        requestId: request._id,
        donorId: new Types.ObjectId(donorId),
        hospitalId: request.hospitalId,
        donatedOn,
      })),
    );
    // FR-R5 — start the 90-day rest period for each donor who gave blood.
    await this.donorModel.updateMany(
      { _id: { $in: dto.donatedDonorIds.map((d) => new Types.ObjectId(d)) } },
      { $set: { lastDonationDate: donatedOn } },
    );

    request.status = RequestStatus.FULFILLED;
    await request.save();
    await this.notifications.withdrawPending(request._id);

    return { message: `Marked fulfilled. ${dto.donatedDonorIds.length} donation(s) recorded; donors enter a 90-day rest period.` };
  }

  private async ownedActiveRequest(hospitalId: string, id: string) {
    const request = await this.requestModel.findById(id);
    if (!request) throw new NotFoundException('Request not found');
    if (request.hospitalId.toString() !== hospitalId) {
      throw new ForbiddenException('You can only manage your own requests');
    }
    const status = this.effectiveStatus(request);
    if (![RequestStatus.OPEN, RequestStatus.PARTIALLY_PLEDGED].includes(status)) {
      throw new BadRequestException(`This request is ${status.toLowerCase()} and can no longer be changed`);
    }
    return request;
  }
}
