import {
  Body,
  Controller,
  Get,
  Headers,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types';
import { CreateOrderDto } from './dto/create-order.dto';
import { OrdersService } from './orders.service';

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  list(@CurrentUser() user: JwtAccessPayload) {
    return this.orders.listOrders(user.sub);
  }

  @Get(':id')
  get(@CurrentUser() user: JwtAccessPayload, @Param('id') id: string) {
    return this.orders.getOrder(user.sub, id);
  }

  @Post()
  create(
    @CurrentUser() user: JwtAccessPayload,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() dto: CreateOrderDto,
  ) {
    return this.orders.createOrder({
      userId: user.sub,
      idempotencyKey,
      items: dto.items,
      shippingAddress: dto.shippingAddress as unknown as Record<
        string,
        unknown
      >,
      couponCode: dto.couponCode,
    });
  }

  @Post(':id/cancel')
  cancel(@CurrentUser() user: JwtAccessPayload, @Param('id') id: string) {
    return this.orders.cancelOrder(user.sub, id);
  }
}
