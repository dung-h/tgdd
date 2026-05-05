import { IsIn, IsString } from 'class-validator';

import { ORDER_ACTIONS, type OrderAction } from '../order-workflow';

export class OrderActionDto {
  @IsString()
  @IsIn(ORDER_ACTIONS)
  action!: OrderAction;
}
