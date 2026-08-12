import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Role, VerificationStatus } from '../enums';
import { User, UserDocument } from '../../users/user.schema';

/** FR-A2 / FR-R1 — only admin-approved hospitals may post/manage requests. */
@Injectable()
export class VerifiedHospitalGuard implements CanActivate {
  constructor(@InjectModel(User.name) private userModel: Model<UserDocument>) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const { user } = context.switchToHttp().getRequest();
    if (!user || user.role !== Role.HOSPITAL) {
      throw new ForbiddenException('Only hospital accounts can manage blood requests');
    }
    const hospital: any = await this.userModel.findById(user.sub).lean();
    if (!hospital || hospital.verification !== VerificationStatus.APPROVED) {
      throw new ForbiddenException(
        'Your hospital account has not been verified yet. An administrator must approve it before you can post requests.',
      );
    }
    return true;
  }
}
