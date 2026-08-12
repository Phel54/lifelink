import { Controller, Get } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection } from 'mongoose';

/** Deployment verification endpoint (Phase 5). */
@Controller('health')
export class HealthController {
  constructor(@InjectConnection() private connection: Connection) {}

  @Get()
  health() {
    return {
      status: 'ok',
      service: 'lifelink-backend',
      database: this.connection.readyState === 1 ? 'connected' : 'disconnected',
      time: new Date().toISOString(),
    };
  }
}
