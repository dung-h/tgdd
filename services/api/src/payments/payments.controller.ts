import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../auth/current-user.decorator';
import type { JwtAccessPayload } from '../auth/types';
import { CompleteSandboxDto } from './dto/complete-sandbox.dto';
import { CreateIntentDto } from './dto/create-intent.dto';
import { PaymentsService } from './payments.service';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'))
@Controller('payments')
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('intents')
  createIntent(
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: CreateIntentDto,
  ) {
    return this.payments.createIntent(user.sub, dto.orderId);
  }

  @Post('sandbox/complete')
  completeSandbox(
    @CurrentUser() user: JwtAccessPayload,
    @Body() dto: CompleteSandboxDto,
  ) {
    return this.payments.completeSandbox(user.sub, dto.paymentId, dto.status);
  }
}
