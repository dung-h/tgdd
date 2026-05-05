import { Module } from '@nestjs/common';
import { AdminAuditController } from './admin-audit.controller';
import { AdminOrdersController } from './admin-orders.controller';
import { AdminOrdersService } from './admin-orders.service';
import { AdminStatsController } from './admin-stats.controller';

@Module({
  controllers: [
    AdminStatsController,
    AdminOrdersController,
    AdminAuditController,
  ],
  providers: [AdminOrdersService],
})
export class AdminModule {}
