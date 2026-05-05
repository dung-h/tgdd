import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types';
import { SyncPushDto } from './dto/push.dto';
import { SyncService } from './sync.service';

@ApiTags('sync')
@Controller('sync')
export class SyncController {
  constructor(private readonly sync: SyncService) {}

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Get('status')
  status(@CurrentUser() user: JwtAccessPayload) {
    return { ok: true, userId: user.sub };
  }

  @ApiQuery({ name: 'scope', required: true, enum: ['catalog'] })
  @ApiQuery({
    name: 'cursor',
    required: false,
    description:
      'Client cursor (ms since epoch). Omit or use 0 for initial sync.',
  })
  @Get('pull')
  pull(@Query('scope') scope: string, @Query('cursor') cursor?: string) {
    const cursorMs = cursor ? Number(cursor) : 0;
    if (scope === 'catalog') return this.sync.pullCatalog(cursorMs);
    return { nextCursor: Date.now(), changes: {} };
  }

  @ApiBearerAuth()
  @UseGuards(AuthGuard('jwt'))
  @Post('push')
  push(@CurrentUser() user: JwtAccessPayload, @Body() dto: SyncPushDto) {
    return this.sync.pushOps(user.sub, dto.ops);
  }
}
