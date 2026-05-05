import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { availableOrderActions, type OrderAction } from './order-workflow';

@Injectable()
export class AdminOrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private includeGraph() {
    return {
      user: { select: { id: true, email: true, role: true } },
      items: {
        include: {
          variant: { include: { product: { include: { images: true } } } },
        },
      },
      payment: true,
      events: { orderBy: { createdAt: 'asc' as const } },
      shipment: {
        include: { events: { orderBy: { createdAt: 'asc' as const } } },
      },
    };
  }

  private withActions<T extends { status: string; paymentStatus: string }>(
    order: T,
  ) {
    return {
      ...order,
      availableActions: availableOrderActions({
        status: order.status,
        paymentStatus: order.paymentStatus,
      }),
    };
  }

  async list() {
    const items = await this.prisma.order.findMany({
      include: this.includeGraph(),
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return items.map((o) => this.withActions(o));
  }

  async get(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: this.includeGraph(),
    });
    if (!order) throw new NotFoundException('Order not found');
    return this.withActions(order);
  }

  async runAction(orderId: string, action: OrderAction) {
    return this.prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: {
          items: true,
          shipment: { include: { events: { orderBy: { createdAt: 'asc' } } } },
          payment: true,
        },
      });
      if (!order) throw new NotFoundException('Order not found');

      if (action === 'CANCEL' && order.status === 'CANCELED') {
        const latest = await tx.order.findUnique({
          where: { id: order.id },
          include: this.includeGraph(),
        });
        if (!latest) throw new NotFoundException('Order not found');
        return this.withActions(latest);
      }

      if (action === 'REFUND' && order.paymentStatus === 'REFUNDED') {
        const latest = await tx.order.findUnique({
          where: { id: order.id },
          include: this.includeGraph(),
        });
        if (!latest) throw new NotFoundException('Order not found');
        return this.withActions(latest);
      }

      const allowed = availableOrderActions({
        status: order.status,
        paymentStatus: order.paymentStatus,
      });
      if (!allowed.includes(action)) {
        throw new BadRequestException(
          `Invalid action ${action} for status=${order.status}, payment=${order.paymentStatus}`,
        );
      }

      const ensureShipment = async () => {
        const existing = await tx.shipment.findUnique({
          where: { orderId: order.id },
          include: { events: { orderBy: { createdAt: 'asc' } } },
        });
        if (existing) return existing;
        return tx.shipment.create({
          data: {
            orderId: order.id,
            status: 'CREATED',
            events: {
              create: [{ status: 'CREATED', note: 'Shipment created' }],
            },
          },
          include: { events: { orderBy: { createdAt: 'asc' } } },
        });
      };

      if (action === 'PACK') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'PACKING' },
        });
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            status: 'PACKING',
            note: 'Order packed by admin',
            actor: 'ADMIN',
          },
        });

        const shipment = await ensureShipment();
        if (shipment.status === 'CREATED') {
          await tx.shipment.update({
            where: { id: shipment.id },
            data: {
              events: {
                create: { status: 'PACKING', note: 'Order packed by admin' },
              },
            },
          });
        }
      }

      if (action === 'SHIP') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'SHIPPED' },
        });
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            status: 'SHIPPED',
            note: 'Order shipped by admin',
            actor: 'ADMIN',
          },
        });

        const shipment = await ensureShipment();
        await tx.shipment.update({
          where: { id: shipment.id },
          data: {
            status: 'IN_TRANSIT',
            events: {
              create: [
                { status: 'PICKED_UP', note: 'Picked up by courier' },
                { status: 'IN_TRANSIT', note: 'Shipping in progress' },
              ],
            },
          },
        });
      }

      if (action === 'DELIVER') {
        await tx.order.update({
          where: { id: order.id },
          data: { status: 'DELIVERED' },
        });
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            status: 'DELIVERED',
            note: 'Order marked delivered by admin',
            actor: 'ADMIN',
          },
        });

        const shipment = await ensureShipment();
        await tx.shipment.update({
          where: { id: shipment.id },
          data: {
            status: 'DELIVERED',
            events: {
              create: { status: 'DELIVERED', note: 'Delivered to customer' },
            },
          },
        });
      }

      if (action === 'CANCEL') {
        const nextPaymentStatus =
          order.paymentStatus === 'PAID' ? 'REFUND_PENDING' : 'CANCELED';
        const changed = await tx.order.updateMany({
          where: {
            id: order.id,
            status: { in: ['CREATED', 'CONFIRMED', 'PACKING'] },
          },
          data: { status: 'CANCELED', paymentStatus: nextPaymentStatus },
        });

        if (changed.count === 0) {
          const latest = await tx.order.findUnique({
            where: { id: order.id },
            include: this.includeGraph(),
          });
          if (latest?.status === 'CANCELED') return this.withActions(latest);
          throw new BadRequestException(
            `Invalid action ${action} for status=${order.status}, payment=${order.paymentStatus}`,
          );
        }

        for (const item of order.items) {
          await tx.productVariant.update({
            where: { id: item.variantId },
            data: { stockQty: { increment: item.qty } },
          });
        }

        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            status: 'CANCELED',
            note: 'Order canceled by admin',
            actor: 'ADMIN',
          },
        });

        if (order.shipment) {
          await tx.shipment.update({
            where: { id: order.shipment.id },
            data: {
              status: 'CANCELED',
              events: {
                create: {
                  status: 'CANCELED',
                  note: 'Shipment canceled by admin',
                },
              },
            },
          });
        }
      }

      if (action === 'REFUND') {
        const changed = await tx.order.updateMany({
          where: {
            id: order.id,
            status: { in: ['CANCELED', 'DELIVERED'] },
            paymentStatus: { in: ['PAID', 'REFUND_PENDING'] },
          },
          data: { paymentStatus: 'REFUNDED' },
        });
        if (changed.count === 0) {
          const latest = await tx.order.findUnique({
            where: { id: order.id },
            include: this.includeGraph(),
          });
          if (latest?.paymentStatus === 'REFUNDED')
            return this.withActions(latest);
          throw new BadRequestException(
            `Invalid action ${action} for status=${order.status}, payment=${order.paymentStatus}`,
          );
        }

        if (order.payment) {
          await tx.payment.updateMany({
            where: { id: order.payment.id },
            data: { status: 'REFUNDED' },
          });
        }
        await tx.orderEvent.create({
          data: {
            orderId: order.id,
            status: 'REFUNDED',
            note: 'Payment refunded by admin',
            actor: 'ADMIN',
          },
        });
      }

      const updated = await tx.order.findUnique({
        where: { id: order.id },
        include: this.includeGraph(),
      });
      if (!updated) throw new NotFoundException('Order not found after action');

      return this.withActions(updated);
    });
  }
}
