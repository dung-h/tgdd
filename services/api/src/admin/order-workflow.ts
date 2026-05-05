export const ORDER_ACTIONS = [
  'PACK',
  'SHIP',
  'DELIVER',
  'CANCEL',
  'REFUND',
] as const;

export type OrderAction = (typeof ORDER_ACTIONS)[number];

export function availableOrderActions(params: {
  status: string;
  paymentStatus: string;
}): OrderAction[] {
  const status = params.status.toUpperCase();
  const paymentStatus = params.paymentStatus.toUpperCase();

  const actions: OrderAction[] = [];

  if (status === 'CONFIRMED') actions.push('PACK');
  if (status === 'PACKING') actions.push('SHIP');
  if (status === 'SHIPPED') actions.push('DELIVER');

  if (['CREATED', 'CONFIRMED', 'PACKING'].includes(status)) {
    actions.push('CANCEL');
  }

  if (
    ['CANCELED', 'DELIVERED'].includes(status) &&
    ['PAID', 'REFUND_PENDING'].includes(paymentStatus)
  ) {
    actions.push('REFUND');
  }

  return actions;
}
