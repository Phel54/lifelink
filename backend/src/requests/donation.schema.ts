import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

@Schema({ timestamps: true, collection: 'donations' })
export class Donation {
  _id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'BloodRequest', required: true, index: true })
  requestId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true, index: true })
  donorId: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  hospitalId: Types.ObjectId;

  @Prop({ type: Date, required: true })
  donatedOn: Date;
}

export type DonationDocument = Donation & Document;
export const DonationSchema = SchemaFactory.createForClass(Donation);
