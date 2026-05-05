import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';
import { PromotionsService } from '../promotions/promotions.service';

function computeTotals(params: {
  lines: Array<{ lineTotal: number }>;
  shippingFee: number;
  discount: number;
  couponCode?: string | null;
}) {
  const { lines, shippingFee, discount } = params;
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const total = subtotal + shippingFee - discount;
  return {
    subtotal,
    shippingFee,
    discount,
    total,
    currency: 'VND',
    ...(params.couponCode ? { couponCode: params.couponCode } : {}),
  };
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promotions: PromotionsService,
  ) {}

  async listOrders(userId: string) {
    return this.prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            variant: { include: { product: { include: { images: true } } } },
          },
        },
        payment: true,
        events: { orderBy: { createdAt: 'asc' } },
        shipment: { include: { events: { orderBy: { createdAt: 'asc' } } } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
  }

  async getOrder(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: {
        items: {
          include: {
            variant: { include: { product: { include: { images: true } } } },
          },
        },
        payment: true,
        events: { orderBy: { createdAt: 'asc' } },
        shipment: { include: { events: { orderBy: { createdAt: 'asc' } } } },
      },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async createOrder(params: {
    userId: string;
    idempotencyKey?: string;
    idempotencyClientOpId?: string;
    items: Array<{ variantId: string; qty: number }>;
    shippingAddress: Record<string, unknown>;
    couponCode?: string;
  }) {
    if (!params.items.length) throw new BadRequestException('Empty order');

    const clientOpId = params.idempotencyClientOpId?.trim()
      ? params.idempotencyClientOpId.trim()
      : params.idempotencyKey?.trim()
        ? `order:create:${params.idempotencyKey.trim()}`
        : undefined;

    if (clientOpId) {
      const existing = await this.prisma.idempotencyKey.findUnique({
        where: { userId_clientOpId: { userId: params.userId, clientOpId } },
      });
      if (existing) return existing.responseJson;
    }

    const variantIds = Array.from(
      new Set(params.items.map((i) => i.variantId)),
    );
    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: variantIds }, deleted: false },
      include: { product: true },
    });
    const byId = new Map(variants.map((v) => [v.id, v]));

    const lines = params.items.map((i) => {
      const v = byId.get(i.variantId);
      if (!v)
        throw new BadRequestException(`Unknown variantId: ${i.variantId}`);
      if (i.qty < 1) throw new BadRequestException('Invalid qty');
      const unitPrice = v.promoPrice ?? v.price;
      return {
        variant: v,
        qty: i.qty,
        unitPrice,
        lineTotal: unitPrice * i.qty,
      };
    });

    const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
    const shippingFee = 0;

    const coupon = await this.promotions.tryApplyCoupon({
      code: params.couponCode,
      subtotal,
    });
    if (
      params.couponCode?.trim() &&
      !coupon.ok &&
      coupon.error !== 'NO_COUPON'
    ) {
      throw new BadRequestException(`Coupon error: ${coupon.error}`);
    }
    const discount = coupon.ok ? coupon.discount : 0;

    const totals = computeTotals({
      lines,
      shippingFee,
      discount,
      couponCode: coupon.ok ? coupon.code : null,
    });

    const created = await this.prisma.$transaction(async (tx) => {
      for (const line of lines) {
        const current = await tx.productVariant.findUnique({
          where: { id: line.variant.id },
          select: { stockQty: true, deleted: true },
        });
        if (!current || current.deleted)
          throw new BadRequestException('Variant unavailable');
        if (current.stockQty < line.qty) {
          throw new BadRequestException(`Out of stock for ${line.variant.sku}`);
        }
        await tx.productVariant.update({
          where: { id: line.variant.id },
          data: { stockQty: { decrement: line.qty } },
        });
      }

      const order = await tx.order.create({
        data: {
          userId: params.userId,
          status: 'CREATED',
          paymentStatus: 'PENDING',
          totals: totals as unknown as Prisma.InputJsonValue,
          shippingAddress: params.shippingAddress as Prisma.InputJsonValue,
          items: {
            create: lines.map((l) => ({
              variantId: l.variant.id,
              qty: l.qty,
              unitPriceSnapshot: l.unitPrice,
              discountSnapshot: 0,
            })),
          },
          events: {
            create: [
              {
                status: 'CREATED',
                note: 'Order created',
                actor: 'CUSTOMER',
              },
            ],
          },
        },
        include: {
          items: true,
        },
      });

      return order;
    });

    const response = { orderId: created.id, status: created.status };
    if (clientOpId) {
      await this.prisma.idempotencyKey.create({
        data: {
          userId: params.userId,
          clientOpId,
          responseJson: response,
        },
      });
    }

    return response;
  }

  async cancelOrder(userId: string, orderId: string) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findFirst({
        where: { id: orderId, userId },
        include: { items: true },
      });
      if (!order) throw new NotFoundException('Order not found');

      if (order.status === 'CANCELED') {
        return { ok: true, idempotent: true };
      }

      const changed = await tx.order.updateMany({
        where: { id: orderId, userId, status: 'CREATED' },
        data: { status: 'CANCELED', paymentStatus: 'CANCELED' },
      });

      if (changed.count === 0) {
        const latest = await tx.order.findUnique({ where: { id: orderId } });
        if (latest?.status === 'CANCELED') {
          return { ok: true, idempotent: true };
        }
        throw new BadRequestException('Only CREATED orders can be canceled');
      }

      for (const item of order.items) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stockQty: { increment: item.qty } },
        });
      }

      await tx.orderEvent.create({
        data: {
          orderId,
          status: 'CANCELED',
          note: 'Order canceled by customer',
          actor: 'CUSTOMER',
        },
      });

      return { ok: true, idempotent: false };
    });
  }
}
