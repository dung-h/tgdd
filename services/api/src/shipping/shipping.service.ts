import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const FLOW = ['CREATED', 'PICKED_UP', 'IN_TRANSIT', 'DELIVERED'] as const;
type ShipmentStatus = (typeof FLOW)[number];

@Injectable()
export class ShippingService {
  constructor(private readonly prisma: PrismaService) {}

  async advanceShipment(shipmentId: string) {
    const shipment = await this.prisma.shipment.findUnique({
      where: { id: shipmentId },
      include: { events: { orderBy: { createdAt: 'asc' } } },
    });
    if (!shipment) throw new NotFoundException('Shipment not found');

    if (!FLOW.includes(shipment.status as ShipmentStatus)) {
      throw new BadRequestException('Unknown shipment status');
    }

    const idx = FLOW.indexOf(shipment.status as ShipmentStatus);
    if (idx === FLOW.length - 1) return shipment;

    const next = FLOW[idx + 1];
    return this.prisma.shipment.update({
      where: { id: shipmentId },
      data: {
        status: next,
        events: { create: { status: next, note: 'Advanced (sandbox)' } },
      },
      include: { events: { orderBy: { createdAt: 'asc' } } },
    });
  }

  async getShipmentForUser(userId: string, shipmentId: string) {
    const shipment = await this.prisma.shipment.findFirst({
      where: { id: shipmentId, order: { userId } },
      include: { events: { orderBy: { createdAt: 'asc' } } },
    });
    if (!shipment) throw new NotFoundException('Shipment not found');
    return shipment;
  }
}
