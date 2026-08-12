import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { BloodType, REGIONS, Role, VerificationStatus } from '../common/enums';

/**
 * Single `users` collection with Mongoose discriminators for the
 * Donor / Hospital / Admin hierarchy (Design §5.1, TD-4).
 */
@Schema({ timestamps: true, discriminatorKey: 'role' })
export class User {
  _id: Types.ObjectId;

  @Prop({ required: true, trim: true })
  name: string;

  @Prop({ required: true, unique: true, lowercase: true, trim: true })
  email: string;

  @Prop({ required: true, select: false })
  passwordHash: string;

  @Prop({ type: String, enum: Object.values(Role), required: true })
  role: Role;

  @Prop({ required: true, trim: true })
  phone: string;

  @Prop({ type: String, enum: REGIONS, required: true })
  region: string;

  @Prop({ default: true })
  isActive: boolean;
}

export type UserDocument = User & Document;
export const UserSchema = SchemaFactory.createForClass(User);

@Schema()
export class Donor {
  @Prop({ type: String, enum: Object.values(BloodType), required: true })
  bloodType: BloodType;

  @Prop({ default: true })
  available: boolean;

  @Prop({ type: Date, default: null })
  lastDonationDate: Date | null;
}
export type DonorDocument = User & Donor & Document;
export const DonorSchema = SchemaFactory.createForClass(Donor);

@Schema()
export class Hospital {
  @Prop({ required: true, trim: true })
  hospitalName: string;

  @Prop({
    type: String,
    enum: Object.values(VerificationStatus),
    default: VerificationStatus.PENDING,
  })
  verification: VerificationStatus;
}
export type HospitalDocument = User & Hospital & Document;
export const HospitalSchema = SchemaFactory.createForClass(Hospital);

@Schema()
export class Admin {}
export const AdminSchema = SchemaFactory.createForClass(Admin);

// Compound index backing the matching query (Design §5.3, NFR-P1).
UserSchema.index({ role: 1, region: 1, bloodType: 1, available: 1, isActive: 1 });
