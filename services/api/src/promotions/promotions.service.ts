import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, Promotion } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

type PromotionRules =
  | {
      kind: 'PERCENT';
      percent: number;
      minSubtotal?: number;
      maxDiscount?: number;
    }
  | {
      kind: 'FIXED';
      amount: number;
      minSubtotal?: number;
    };

function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

function asInt(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  return Math.trunc(n);
}

function parseRules(rules: unknown): PromotionRules | null {
  if (!rules || typeof rules !== 'object' || Array.isArray(rules)) return null;
  const o = rules as Record<string, unknown>;
  const kind = typeof o.kind === 'string' ? o.kind : null;

  if (kind === 'PERCENT') {
    const percent = asInt(o.percent);
    if (percent == null || percent < 1 || percent > 100) return null;
    const minSubtotal = asInt(o.minSubtotal);
    const maxDiscount = asInt(o.maxDiscount);
    return {
      kind: 'PERCENT',
      percent,
      ...(minSubtotal != null && minSubtotal >= 0 ? { minSubtotal } : {}),
      ...(maxDiscount != null && maxDiscount >= 0 ? { maxDiscount } : {}),
    };
  }

  if (kind === 'FIXED') {
    const amount = asInt(o.amount);
    if (amount == null || amount < 1) return null;
    const minSubtotal = asInt(o.minSubtotal);
    return {
      kind: 'FIXED',
      amount,
      ...(minSubtotal != null && minSubtotal >= 0 ? { minSubtotal } : {}),
    };
  }

  return null;
}

function isActive(p: Promotion, now: Date) {
  if (p.deleted) return false;
  if (p.activeFrom && p.activeFrom.getTime() > now.getTime()) return false;
  if (p.activeTo && p.activeTo.getTime() < now.getTime()) return false;
  return true;
}

@Injectable()
export class PromotionsService {
  constructor(private readonly prisma: PrismaService) {}

  async findActiveByCode(codeRaw: string): Promise<Promotion | null> {
    const code = normalizeCode(codeRaw);
    if (!code) return null;
    const promo = await this.prisma.promotion.findUnique({ where: { code } });
    if (!promo) return null;
    return isActive(promo, new Date()) ? promo : null;
  }

  computeDiscount(subtotal: number, promo: Promotion): number {
    const rules = parseRules(promo.rules as unknown);
    if (!rules) return 0;

    const minSubtotal = rules.minSubtotal ?? 0;
    if (subtotal < minSubtotal) return 0;

    let discount = 0;
    if (rules.kind === 'PERCENT') {
      discount = Math.floor((subtotal * rules.percent) / 100);
      if (rules.maxDiscount != null)
        discount = Math.min(discount, rules.maxDiscount);
    } else {
      discount = rules.amount;
    }

    discount = Math.max(0, Math.min(discount, subtotal));
    return discount;
  }

  async tryApplyCoupon(params: {
    code?: string;
    subtotal: number;
  }): Promise<
    | { ok: true; code: string; kind: string; discount: number }
    | { ok: false; error: string }
  > {
    const codeRaw = params.code?.trim() ?? '';
    if (!codeRaw) return { ok: false, error: 'NO_COUPON' };

    const promo = await this.findActiveByCode(codeRaw);
    if (!promo) return { ok: false, error: 'INVALID_COUPON' };

    const discount = this.computeDiscount(params.subtotal, promo);
    if (discount <= 0) return { ok: false, error: 'COUPON_NOT_APPLICABLE' };

    const rules = parseRules(promo.rules as unknown);
    return {
      ok: true,
      code: promo.code,
      kind: rules?.kind ?? promo.type,
      discount,
    };
  }

  async adminList() {
    return this.prisma.promotion.findMany({
      where: { deleted: false },
      orderBy: { updatedAt: 'desc' },
      take: 100,
    });
  }

  async adminUpsert(dto: {
    code: string;
    kind: 'PERCENT' | 'FIXED';
    percent?: number;
    amount?: number;
    minSubtotal?: number;
    maxDiscount?: number;
    activeFrom?: string;
    activeTo?: string;
  }) {
    const code = normalizeCode(dto.code);
    if (code.length < 3) throw new BadRequestException('Invalid code');

    let rules: PromotionRules;
    if (dto.kind === 'PERCENT') {
      if (dto.percent == null || dto.percent < 1 || dto.percent > 100) {
        throw new BadRequestException('percent must be 1..100');
      }
      rules = {
        kind: 'PERCENT',
        percent: Math.trunc(dto.percent),
        ...(dto.minSubtotal != null
          ? { minSubtotal: Math.max(0, Math.trunc(dto.minSubtotal)) }
          : {}),
        ...(dto.maxDiscount != null
          ? { maxDiscount: Math.max(0, Math.trunc(dto.maxDiscount)) }
          : {}),
      };
    } else {
      if (dto.amount == null || dto.amount < 1) {
        throw new BadRequestException('amount must be >= 1');
      }
      rules = {
        kind: 'FIXED',
        amount: Math.trunc(dto.amount),
        ...(dto.minSubtotal != null
          ? { minSubtotal: Math.max(0, Math.trunc(dto.minSubtotal)) }
          : {}),
      };
    }

    const activeFrom = dto.activeFrom ? new Date(dto.activeFrom) : null;
    const activeTo = dto.activeTo ? new Date(dto.activeTo) : null;
    if (activeFrom && Number.isNaN(activeFrom.getTime())) {
      throw new BadRequestException('activeFrom invalid');
    }
    if (activeTo && Number.isNaN(activeTo.getTime())) {
      throw new BadRequestException('activeTo invalid');
    }

    return this.prisma.promotion.upsert({
      where: { code },
      update: {
        type: dto.kind,
        rules: rules as unknown as Prisma.InputJsonValue,
        activeFrom,
        activeTo,
      },
      create: {
        code,
        type: dto.kind,
        rules: rules as unknown as Prisma.InputJsonValue,
        activeFrom,
        activeTo,
      },
    });
  }

  async adminDelete(id: string) {
    return this.prisma.promotion.update({
      where: { id },
      data: { deleted: true },
    });
  }
}
