import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PromotionsService } from '../promotions/promotions.service';

@Injectable()
export class CartService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly promotions: PromotionsService,
  ) {}

  async quote(
    items: Array<{ variantId: string; qty: number }>,
    couponCode?: string,
  ) {
    if (!items.length) throw new BadRequestException('Empty cart');
    const variantIds = Array.from(new Set(items.map((i) => i.variantId)));

    const variants = await this.prisma.productVariant.findMany({
      where: { id: { in: variantIds }, deleted: false },
      include: {
        product: {
          include: {
            images: {
              where: { deleted: false },
              orderBy: { sortOrder: 'asc' },
            },
            brand: true,
            category: true,
          },
        },
      },
    });

    const byId = new Map(variants.map((v) => [v.id, v]));
    const lines = items.map((i) => {
      const v = byId.get(i.variantId);
      if (!v)
        throw new BadRequestException(`Unknown variantId: ${i.variantId}`);
      const unitPrice = v.promoPrice ?? v.price;
      return {
        variantId: v.id,
        sku: v.sku,
        qty: i.qty,
        unitPrice,
        lineTotal: unitPrice * i.qty,
        stockQty: v.stockQty,
        attributes: v.attributes,
        product: {
          id: v.product.id,
          name: v.product.name,
          slug: v.product.slug,
          brand: v.product.brand,
          category: v.product.category,
          imageUrl: v.product.images[0]?.url ?? null,
        },
      };
    });

    const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
    const shippingFee = 0;
    const coupon = await this.promotions.tryApplyCoupon({
      code: couponCode,
      subtotal,
    });
    const discount = coupon.ok ? coupon.discount : 0;
    const total = subtotal + shippingFee - discount;
    const couponError =
      !coupon.ok && couponCode && coupon.error !== 'NO_COUPON'
        ? coupon.error
        : null;

    return {
      lines,
      totals: { subtotal, shippingFee, discount, total, currency: 'VND' },
      coupon: coupon.ok
        ? { code: coupon.code, kind: coupon.kind, discount: coupon.discount }
        : null,
      couponError,
    };
  }
}
