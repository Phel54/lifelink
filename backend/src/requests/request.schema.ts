import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Schema as MongooseSchema, Types } from 'mongoose';
import { BloodType, REGIONS, RequestStatus, Urgency } from '../common/enums';

@Schema({ timestamps: true, collection: 'requests' })
export class BloodRequest {
  _id: Types.ObjectId;

  @Prop({ type: MongooseSchema.Types.ObjectId, ref: 'User', required: true, index: true })
  hospitalId: Types.ObjectId;

  @Prop({ type: String, enum: Object.values(BloodType), required: true })
  bloodTypeNeeded: BloodType;

  @Prop({ required: true, min: 1, max: 20 })
  units: number;

  @Prop({ type: String, enum: Object.values(Urgency), required: true })
  urgency: Urgency;

  @Prop({ type: String, enum: REGIONS, required: true })
  region: string;

  @Prop({ type: Date, required: true })
  neededBy: Date;

  @Prop({ default: '' })
  note: string;

  @Prop({ type: String, enum: Object.values(RequestStatus), default: RequestStatus.OPEN })
  status: RequestStatus;

  createdAt: Date;
}

export type BloodRequestDocument = BloodRequest & Document;
export const BloodRequestSchema = SchemaFactory.createForClass(BloodRequest);
BloodRequestSchema.index({ hospitalId: 1, createdAt: -1 });
BloodRequestSchema.index({ status: 1, neededBy: 1 });
