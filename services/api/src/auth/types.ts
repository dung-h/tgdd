import { Role } from '@prisma/client';

export type JwtAccessPayload = {
  sub: string;
  email: string;
  role: Role;
};

export type JwtRefreshPayload = {
  sub: string;
  tokenType: 'refresh';
};
