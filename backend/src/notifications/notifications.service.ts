import { BadRequestException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { NotificationStatus, RequestStatus } from '../common/enums';
import { BloodRequest, BloodRequestDocument } from '../requests/request.schema';
import { NotificationChannel } from './notification-channel';
import { Notification, NotificationDocument } from './notification.schema';

export const NOTIFICATION_CHANNEL = 'NOTIFICATION_CHANNEL';

@Injectable()
export class NotificationsService {
  constructor(
    @InjectModel(Notification.name) private notifModel: Model<NotificationDocument>,
    @InjectModel(BloodRequest.name) private requestModel: Model<BloodRequestDocument>,
    @Inject(NOTIFICATION_CHANNEL) private channel: NotificationChannel,
  ) {}

  /** UC9 / FR-M3 — create one PENDING notification per matched donor. */
  async notifyAll(requestId: Types.ObjectId, donorIds: Types.ObjectId[]) {
    if (donorIds.length === 0) return [];
    const docs = await this.notifModel.insertMany(
      donorIds.map((donorId) => ({ requestId, donorId, status: NotificationStatus.PENDING })),
      { ordered: false },
    );
    await this.channel.deliver(docs);
    return docs;
  }

  /** UC10 — donor inbox. Patient details are never included (FR-M3). */
  async inbox(donorId: string) {
    const items = await this.notifModel
      .find({ donorId, status: { $in: [NotificationStatus.PENDING, NotificationStatus.PLEDGED] } })
      .sort({ createdAt: -1 })
      .populate({
        path: 'requestId',
        select: 'bloodTypeNeeded units urgency region neededBy note status hospitalId',
        populate: { path: 'hospitalId', select: 'hospitalName region' },
      })
      .lean();
    // Lazy expiry (TD-2): hide notifications whose request has passed its neededBy date.
    const now = new Date();
    return items.filter((n: any) => {
      const req = n.requestId;
      if (!req) return false;
      const active = [RequestStatus.OPEN, RequestStatus.PARTIALLY_PLEDGED].includes(req.status);
      const expired = new Date(req.neededBy) < now;
      return n.status === NotificationStatus.PLEDGED || (active && !expired);
    });
  }

  /** UC10 / FR-M4 — pledge or decline. */
  async respond(donorId: string, notificationId: string, action: 'PLEDGE' | 'DECLINE') {
    const notif = await this.notifModel.findOne({ _id: notificationId, donorId });
    if (!notif) throw new NotFoundException('Notification not found');
    if (notif.status !== NotificationStatus.PENDING) {
      throw new BadRequestException(`You have already responded (${notif.status.toLowerCase()})`);
    }

    const request = await this.requestModel.findById(notif.requestId);
    if (!request) throw new NotFoundException('The request no longer exists');
    const active =
      [RequestStatus.OPEN, RequestStatus.PARTIALLY_PLEDGED].includes(request.status) &&
      request.neededBy >= new Date();
    if (!active) throw new BadRequestException('This request is no longer active');

    notif.status = action === 'PLEDGE' ? NotificationStatus.PLEDGED : NotificationStatus.DECLINED;
    notif.respondedAt = new Date();
    await notif.save();

    if (action === 'PLEDGE' && request.status === RequestStatus.OPEN) {
      request.status = RequestStatus.PARTIALLY_PLEDGED;
      await request.save();
    }
    return { message: action === 'PLEDGE' ? 'Thank you! The hospital can now contact you.' : 'Response recorded.' };
  }

  /** FR-R4 — withdraw all still-pending notifications for a request. */
  async withdrawPending(requestId: Types.ObjectId) {
    await this.notifModel.updateMany(
      { requestId, status: NotificationStatus.PENDING },
      { $set: { status: NotificationStatus.WITHDRAWN } },
    );
  }

  /** Pledged notifications with donor contact — for the request owner only (NFR-S4). */
  async pledgesForRequest(requestId: Types.ObjectId) {
    return this.notifModel
      .find({ requestId, status: NotificationStatus.PLEDGED })
      .populate('donorId', 'name phone bloodType region')
      .lean();
  }

  async matchCount(requestId: Types.ObjectId) {
    return this.notifModel.countDocuments({ requestId });
  }
}
