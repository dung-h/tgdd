import { Body, Controller, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CartService } from './cart.service';
import { QuoteDto } from './dto/quote.dto';

@ApiTags('cart')
@Controller('cart')
export class CartController {
  constructor(private readonly cart: CartService) {}

  @Post('quote')
  quote(@Body() dto: QuoteDto) {
    return this.cart.quote(dto.items, dto.couponCode);
  }
}
