import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async createIntent(userId: string, orderId: string) {
    const order = await this.prisma.order.findFirst({
      where: { id: orderId, userId },
      include: { payment: true },
    });
    if (!order) throw new NotFoundException('Order not found');
    if (order.status !== 'CREATED') {
      throw new BadRequestException('Order not payable');
    }

    const payment =
      order.payment ??
      (await this.prisma.payment.create({
        data: {
          orderId: order.id,
          provider: 'SANDBOX',
          status: 'PENDING',
          meta: { createdAt: new Date().toISOString() },
        },
      }));

    return {
      orderId: order.id,
      paymentId: payment.id,
      status: payment.status,
      provider: payment.provider,
    };
  }

  async completeSandbox(
    userId: string,
    paymentId: string,
    status: 'SUCCEEDED' | 'FAILED',
  ) {
    const payment = await this.prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });
    if (!payment) throw new NotFoundException('Payment not found');
    if (payment.order.userId !== userId)
      throw new NotFoundException('Payment not found');

    if (payment.status === 'SUCCEEDED') {
      return { ok: true, paymentId: payment.id, status: payment.status };
    }

    if (status === 'FAILED') {
      await this.prisma.$transaction([
        this.prisma.payment.update({
          where: { id: paymentId },
          data: { status: 'FAILED' },
        }),
        this.prisma.order.update({
          where: { id: payment.orderId },
          data: { paymentStatus: 'FAILED' },
        }),
        this.prisma.orderEvent.create({
          data: {
            orderId: payment.orderId,
            status: 'PAYMENT_FAILED',
            note: 'Sandbox payment failed',
            actor: 'SYSTEM',
          },
        }),
      ]);
      return { ok: true, paymentId: payment.id, status: 'FAILED' };
    }

    // SUCCEEDED: confirm order and create shipment
    await this.prisma.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: { status: 'SUCCEEDED' },
      });
      await tx.order.update({
        where: { id: payment.orderId },
        data: { paymentStatus: 'PAID', status: 'CONFIRMED' },
      });
      await tx.orderEvent.create({
        data: {
          orderId: payment.orderId,
          status: 'CONFIRMED',
          note: 'Payment succeeded, order confirmed',
          actor: 'SYSTEM',
        },
      });

      const existingShipment = await tx.shipment.findUnique({
        where: { orderId: payment.orderId },
      });
      if (!existingShipment) {
        await tx.shipment.create({
          data: {
            orderId: payment.orderId,
            status: 'CREATED',
            events: {
              create: [
                { status: 'CREATED', note: 'Shipment created (sandbox)' },
              ],
            },
          },
        });
      }
    });

    return { ok: true, paymentId: payment.id, status: 'SUCCEEDED' };
  }
}
