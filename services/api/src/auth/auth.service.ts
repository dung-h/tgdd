import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import argon2 from 'argon2';
import type { StringValue } from 'ms';
import { UsersService } from '../users/users.service';
import { JwtAccessPayload, JwtRefreshPayload } from './types';

type ExpiresIn = number | StringValue;

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly jwt: JwtService,
  ) {}

  private accessTtl: ExpiresIn =
    (process.env.JWT_ACCESS_TTL as ExpiresIn | undefined) ?? '15m';
  private refreshTtl: ExpiresIn =
    (process.env.JWT_REFRESH_TTL as ExpiresIn | undefined) ?? '7d';
  private accessSecret =
    process.env.JWT_ACCESS_SECRET ?? 'dev_access_secret_change_me';
  private refreshSecret =
    process.env.JWT_REFRESH_SECRET ?? 'dev_refresh_secret_change_me';

  async register(params: { email: string; password: string }) {
    const passwordHash = await argon2.hash(params.password);
    const user = await this.users.create({
      email: params.email,
      passwordHash,
      role: Role.CUSTOMER,
    });

    return this.issueTokens(user.id, user.email, user.role);
  }

  async login(params: { email: string; password: string }) {
    const user = await this.users.findByEmail(params.email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await argon2.verify(user.passwordHash, params.password);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user.id, user.email, user.role);
  }

  async refresh(params: { refreshToken: string }) {
    let payload: JwtRefreshPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtRefreshPayload>(
        params.refreshToken,
        {
          secret: this.refreshSecret,
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (payload.tokenType !== 'refresh') {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const user = await this.users.findById(payload.sub);
    if (!user.refreshTokenHash) {
      throw new UnauthorizedException('Refresh token revoked');
    }

    const ok = await argon2.verify(user.refreshTokenHash, params.refreshToken);
    if (!ok) throw new UnauthorizedException('Invalid refresh token');

    return this.issueTokens(user.id, user.email, user.role);
  }

  async logout(userId: string) {
    await this.users.setRefreshTokenHash(userId, null);
    return { ok: true };
  }

  private async issueTokens(userId: string, email: string, role: Role) {
    const accessPayload: JwtAccessPayload = { sub: userId, email, role };
    const refreshPayload: JwtRefreshPayload = {
      sub: userId,
      tokenType: 'refresh',
    };

    const accessToken = await this.jwt.signAsync(accessPayload, {
      secret: this.accessSecret,
      expiresIn: this.accessTtl,
    });

    const refreshToken = await this.jwt.signAsync(refreshPayload, {
      secret: this.refreshSecret,
      expiresIn: this.refreshTtl,
    });

    const refreshTokenHash = await argon2.hash(refreshToken);
    await this.users.setRefreshTokenHash(userId, refreshTokenHash);

    return {
      user: { id: userId, email, role },
      accessToken,
      refreshToken,
    };
  }
}
