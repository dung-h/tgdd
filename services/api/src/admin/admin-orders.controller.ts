import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { OrderActionDto } from './dto/order-action.dto';
import { AdminOrdersService } from './admin-orders.service';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('admin/orders')
export class AdminOrdersController {
  constructor(private readonly adminOrders: AdminOrdersService) {}

  @Get()
  list() {
    return this.adminOrders.list();
  }

  @Get(':id')
  get(@Param('id') id: string) {
    return this.adminOrders.get(id);
  }

  @Post(':id/action')
  action(@Param('id') id: string, @Body() dto: OrderActionDto) {
    return this.adminOrders.runAction(id, dto.action);
  }
}
