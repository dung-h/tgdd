import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { AdminUpsertPromotionDto } from './dto/admin-upsert-promotion.dto';
import { PromotionsService } from './promotions.service';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('admin/promotions')
export class AdminPromotionsController {
  constructor(private readonly promotions: PromotionsService) {}

  @Get()
  list() {
    return this.promotions.adminList();
  }

  @Post()
  upsert(@Body() dto: AdminUpsertPromotionDto) {
    return this.promotions.adminUpsert(dto);
  }

  @Delete(':id')
  delete(@Param('id') id: string) {
    return this.promotions.adminDelete(id);
  }
}
