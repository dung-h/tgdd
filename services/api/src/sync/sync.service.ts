import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OrdersService } from '../orders/orders.service';
import { Prisma } from '@prisma/client';

function isRecord(v: unknown): v is Record<string, unknown> {
  return !!v && typeof v === 'object' && !Array.isArray(v);
}

function asNonEmptyString(v: unknown): string | null {
  return typeof v === 'string' && v.trim().length ? v.trim() : null;
}

function asPositiveInt(v: unknown): number | null {
  const n = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
  if (!Number.isFinite(n)) return null;
  const i = Math.trunc(n);
  return i >= 1 ? i : null;
}

function parseOrderCreatePayload(payload: unknown): {
  items: Array<{ variantId: string; qty: number }>;
  shippingAddress: Record<string, unknown>;
  couponCode?: string;
} {
  if (!isRecord(payload)) {
    throw new BadRequestException('order.create: payload must be an object');
  }

  const rawItems = payload.items;
  if (!Array.isArray(rawItems) || rawItems.length < 1) {
    throw new BadRequestException('order.create: items is required');
  }
  const items = rawItems.map((it, idx) => {
    if (!isRecord(it)) {
      throw new BadRequestException(`order.create: items[${idx}] is invalid`);
    }
    const variantId = asNonEmptyString(it.variantId);
    const qty = asPositiveInt(it.qty);
    if (!variantId) {
      throw new BadRequestException(
        `order.create: items[${idx}].variantId is required`,
      );
    }
    if (!qty) {
      throw new BadRequestException(
        `order.create: items[${idx}].qty is invalid`,
      );
    }
    return { variantId, qty };
  });

  const shippingAddress = payload.shippingAddress;
  if (!isRecord(shippingAddress)) {
    throw new BadRequestException('order.create: shippingAddress is required');
  }

  const couponCode = asNonEmptyString(payload.couponCode);
  return { items, shippingAddress, ...(couponCode ? { couponCode } : {}) };
}

type CatalogChanges = {
  categories: unknown[];
  brands: unknown[];
  products: unknown[];
  variants: unknown[];
  images: unknown[];
};

@Injectable()
export class SyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orders: OrdersService,
  ) {}

  async pullCatalog(
    cursorMs: number,
  ): Promise<{ nextCursor: number; changes: CatalogChanges }> {
    const cursorDate = new Date(cursorMs);
    const snapshotTime = new Date();

    const [categories, brands, products, variants, images] =
      await this.prisma.$transaction([
        this.prisma.category.findMany({
          where: { updatedAt: { gt: cursorDate, lte: snapshotTime } },
        }),
        this.prisma.brand.findMany({
          where: { updatedAt: { gt: cursorDate, lte: snapshotTime } },
        }),
        this.prisma.product.findMany({
          where: { updatedAt: { gt: cursorDate, lte: snapshotTime } },
        }),
        this.prisma.productVariant.findMany({
          where: { updatedAt: { gt: cursorDate, lte: snapshotTime } },
        }),
        this.prisma.productImage.findMany({
          where: { updatedAt: { gt: cursorDate, lte: snapshotTime } },
        }),
      ]);

    return {
      nextCursor: snapshotTime.getTime(),
      changes: { categories, brands, products, variants, images },
    };
  }

  async pushOps(
    userId: string,
    ops: Array<{ clientOpId: string; type: string; payload: unknown }>,
  ) {
    const results: Array<{
      clientOpId: string;
      ok: boolean;
      result: unknown;
    }> = [];

    for (const op of ops) {
      if (!asNonEmptyString(op?.clientOpId)) {
        throw new BadRequestException('Missing clientOpId');
      }
      if (!asNonEmptyString(op?.type)) {
        throw new BadRequestException('Missing op type');
      }

      const existing = await this.prisma.idempotencyKey.findUnique({
        where: { userId_clientOpId: { userId, clientOpId: op.clientOpId } },
      });
      if (existing) {
        results.push({
          clientOpId: op.clientOpId,
          ok: true,
          result: existing.responseJson,
        });
        continue;
      }

      let response: unknown;

      if (op.type === 'order.create') {
        const { items, shippingAddress, couponCode } = parseOrderCreatePayload(
          op.payload,
        );

        response = await this.orders.createOrder({
          userId,
          idempotencyClientOpId: op.clientOpId,
          items,
          shippingAddress,
          couponCode,
        });
      } else {
        // Unknown op: accept-and-record to keep the client queue unblocked.
        response = {
          accepted: true,
          type: op.type,
          note: 'No-op (unsupported op type)',
        };
      }

      await this.prisma.idempotencyKey.create({
        data: {
          userId,
          clientOpId: op.clientOpId,
          responseJson: response as Prisma.InputJsonValue,
        },
      });

      results.push({ clientOpId: op.clientOpId, ok: true, result: response });
    }

    return { results };
  }
}
