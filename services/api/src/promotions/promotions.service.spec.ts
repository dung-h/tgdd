import { PromotionsService } from './promotions.service';

describe('PromotionsService.computeDiscount', () => {
  const svc = new PromotionsService({} as never);

  it('applies percent coupon with cap', () => {
    const discount = svc.computeDiscount(5_000_000, {
      rules: {
        kind: 'PERCENT',
        percent: 20,
        maxDiscount: 700_000,
        minSubtotal: 1_000_000,
      },
    } as never);
    expect(discount).toBe(700_000);
  });

  it('applies fixed coupon and clamps at subtotal', () => {
    const discount = svc.computeDiscount(300_000, {
      rules: {
        kind: 'FIXED',
        amount: 500_000,
        minSubtotal: 100_000,
      },
    } as never);
    expect(discount).toBe(300_000);
  });

  it('returns 0 when subtotal under min', () => {
    const discount = svc.computeDiscount(800_000, {
      rules: {
        kind: 'PERCENT',
        percent: 10,
        minSubtotal: 1_000_000,
      },
    } as never);
    expect(discount).toBe(0);
  });
});
