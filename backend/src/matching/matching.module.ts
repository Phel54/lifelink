import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { MatchingService } from './matching.service';

@Module({
  imports: [UsersModule],
  providers: [MatchingService],
  exports: [MatchingService],
})
export class MatchingModule {}
