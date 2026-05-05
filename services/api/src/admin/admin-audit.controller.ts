import { Controller, Get, Query, UseGuards } from '@nestjs/common';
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
@Controller('admin/audit-logs')
export class AdminAuditController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(
    @Query('take') takeRaw?: string,
    @Query('skip') skipRaw?: string,
    @Query('q') qRaw?: string,
  ) {
    const take = Math.min(Math.max(Number(takeRaw ?? 50) || 50, 1), 200);
    const skip = Math.max(Number(skipRaw ?? 0) || 0, 0);
    const q = (qRaw ?? '').trim();

    const where = q
      ? {
          OR: [
            { method: { contains: q, mode: 'insensitive' as const } },
            { path: { contains: q, mode: 'insensitive' as const } },
            { ip: { contains: q, mode: 'insensitive' as const } },
            { userAgent: { contains: q, mode: 'insensitive' as const } },
            {
              user: {
                is: {
                  email: { contains: q, mode: 'insensitive' as const },
                },
              },
            },
          ],
        }
      : {};

    return this.prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { id: true, email: true, role: true } },
      },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
  }
}
