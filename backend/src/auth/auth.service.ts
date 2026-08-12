import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { Role, VerificationStatus } from '../common/enums';
import { User, UserDocument } from '../users/user.schema';
import { LoginDto } from './dto/login.dto';
import { RegisterDonorDto } from './dto/register-donor.dto';
import { RegisterHospitalDto } from './dto/register-hospital.dto';

const BCRYPT_ROUNDS = 10; // NFR-S2

@Injectable()
export class AuthService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private jwt: JwtService,
  ) {}

  private async ensureEmailFree(email: string) {
    const existing = await this.userModel.findOne({ email: email.toLowerCase() }).lean();
    if (existing) throw new ConflictException('An account with this e-mail already exists');
  }

  async registerDonor(dto: RegisterDonorDto) {
    await this.ensureEmailFree(dto.email);
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.userModel.create({
      role: Role.DONOR,
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      phone: dto.phone,
      region: dto.region,
      bloodType: dto.bloodType,
      available: dto.available ?? true,
      lastDonationDate: dto.lastDonationDate ? new Date(dto.lastDonationDate) : null,
    });
    return this.issueToken(user);
  }

  async registerHospital(dto: RegisterHospitalDto) {
    await this.ensureEmailFree(dto.email);
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    const user = await this.userModel.create({
      role: Role.HOSPITAL,
      name: dto.name,
      email: dto.email.toLowerCase(),
      passwordHash,
      phone: dto.phone,
      region: dto.region,
      hospitalName: dto.hospitalName,
      verification: VerificationStatus.PENDING,
    });
    return this.issueToken(user);
  }

  async login(dto: LoginDto) {
    const user = await this.userModel
      .findOne({ email: dto.email.toLowerCase() })
      .select('+passwordHash');
    // Constant-shaped failure: never reveal whether the e-mail exists (NFR-S1).
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('Invalid e-mail or password');
    }
    if (!user.isActive) throw new UnauthorizedException('Account is deactivated');
    return this.issueToken(user);
  }

  private issueToken(user: UserDocument) {
    const payload = { sub: user._id.toString(), role: user.role, email: user.email, name: user.name };
    return {
      accessToken: this.jwt.sign(payload),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        region: user.region,
        ...(user.role === Role.HOSPITAL && {
          hospitalName: (user as any).hospitalName,
          verification: (user as any).verification,
        }),
        ...(user.role === Role.DONOR && { bloodType: (user as any).bloodType }),
      },
    };
  }
}
