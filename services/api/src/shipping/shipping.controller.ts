import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser } from '../auth/current-user.decorator';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import type { JwtAccessPayload } from '../auth/types';
import { ShippingService } from './shipping.service';

@ApiTags('shipping')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller()
export class ShippingController {
  constructor(private readonly shipping: ShippingService) {}

  @Get('shipments/:id')
  get(@CurrentUser() user: JwtAccessPayload, @Param('id') id: string) {
    return this.shipping.getShipmentForUser(user.sub, id);
  }

  @ApiTags('admin')
  @Roles(Role.ADMIN)
  @UseGuards(AuthGuard('jwt'), RolesGuard)
  @Post('admin/shipments/:id/advance')
  advance(@Param('id') id: string) {
    return this.shipping.advanceShipment(id);
  }
}
