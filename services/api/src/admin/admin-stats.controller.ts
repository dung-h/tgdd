import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { PrismaService } from '../prisma/prisma.service';

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Controller('admin/stats')
export class AdminStatsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async stats() {
    const [users, products, variants, orders] = await this.prisma.$transaction([
      this.prisma.user.count(),
      this.prisma.product.count({ where: { deleted: false } }),
      this.prisma.productVariant.count({ where: { deleted: false } }),
      this.prisma.order.count(),
    ]);

    return { users, products, variants, orders };
  }
}
