import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';

@ApiTags('health')
@Controller('healthz')
export class HealthController {
  @Get()
  healthz() {
    return { ok: true, ts: new Date().toISOString() };
  }
}
