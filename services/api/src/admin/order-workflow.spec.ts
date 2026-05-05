import { availableOrderActions } from './order-workflow';

describe('availableOrderActions', () => {
  it('returns pack for confirmed', () => {
    expect(
      availableOrderActions({ status: 'CONFIRMED', paymentStatus: 'PAID' }),
    ).toEqual(['PACK', 'CANCEL']);
  });

  it('returns ship for packing', () => {
    expect(
      availableOrderActions({ status: 'PACKING', paymentStatus: 'PAID' }),
    ).toEqual(['SHIP', 'CANCEL']);
  });

  it('returns deliver for shipped', () => {
    expect(
      availableOrderActions({ status: 'SHIPPED', paymentStatus: 'PAID' }),
    ).toEqual(['DELIVER']);
  });

  it('returns refund for canceled paid order', () => {
    expect(
      availableOrderActions({ status: 'CANCELED', paymentStatus: 'PAID' }),
    ).toEqual(['REFUND']);
  });
});
