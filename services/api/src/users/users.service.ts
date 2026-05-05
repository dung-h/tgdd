import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(params: { email: string; passwordHash: string; role?: Role }) {
    const existing = await this.prisma.user.findUnique({
      where: { email: params.email },
      select: { id: true },
    });
    if (existing) throw new ConflictException('Email already in use');

    return this.prisma.user.create({
      data: {
        email: params.email,
        passwordHash: params.passwordHash,
        role: params.role ?? Role.CUSTOMER,
      },
    });
  }

  async setRefreshTokenHash(userId: string, refreshTokenHash: string | null) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { refreshTokenHash },
    });
  }
}
