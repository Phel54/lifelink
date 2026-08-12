import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/** Rejects requests without a valid Bearer JWT (NFR-S1). */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {}
