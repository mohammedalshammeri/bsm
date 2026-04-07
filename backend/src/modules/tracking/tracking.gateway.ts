import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  ConnectedSocket,
  MessageBody,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../common/prisma/prisma.service';
import { Order } from '@prisma/client';

interface AuthenticatedSocket extends Socket {
  userId?: string;
  userRole?: string;
  driverId?: string;
}

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/tracking',
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TrackingGateway.name);

  constructor(
    private jwtService: JwtService,
    private config: ConfigService,
    private prisma: PrismaService,
  ) {}

  async handleConnection(client: AuthenticatedSocket) {
    try {
      const token =
        client.handshake.auth.token ??
        client.handshake.headers.authorization?.replace('Bearer ', '');

      if (!token) {
        client.disconnect();
        return;
      }

      const payload = this.jwtService.verify(token, {
        secret: this.config.getOrThrow('JWT_SECRET'),
      });

      client.userId = payload.sub;
      client.userRole = payload.role;

      if (payload.role === 'DRIVER') {
        const driver = await this.prisma.driver.findUnique({
          where: { userId: payload.sub },
        });
        if (driver) {
          client.driverId = driver.id;
          client.join(`driver:${driver.id}`);
        }
      }

      client.join(`user:${payload.sub}`);
      this.logger.log(`Client connected: ${client.id} (${payload.role})`);
    } catch {
      client.disconnect();
    }
  }

  handleDisconnect(client: AuthenticatedSocket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join:order')
  handleJoinOrder(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { orderId: string },
  ) {
    client.join(`order:${data.orderId}`);
    this.logger.debug(`${client.id} joined order room: ${data.orderId}`);
  }

  @SubscribeMessage('leave:order')
  handleLeaveOrder(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody() data: { orderId: string },
  ) {
    client.leave(`order:${data.orderId}`);
  }

  @SubscribeMessage('driver:location')
  async handleDriverLocation(
    @ConnectedSocket() client: AuthenticatedSocket,
    @MessageBody()
    data: {
      lat: number;
      lng: number;
      heading?: number;
      speed?: number;
      accuracy?: number;
    },
  ) {
    if (!client.driverId) return;

    await this.prisma.$transaction([
      this.prisma.driver.update({
        where: { id: client.driverId },
        data: {
          currentLat: data.lat,
          currentLng: data.lng,
          locationUpdatedAt: new Date(),
        },
      }),
      this.prisma.driverLocation.create({
        data: {
          driverId: client.driverId,
          lat: data.lat,
          lng: data.lng,
          heading: data.heading,
          speed: data.speed,
          accuracy: data.accuracy,
        },
      }),
    ]);

    const activeOrder = await this.prisma.order.findFirst({
      where: {
        driverId: client.driverId,
        status: { in: ['ACCEPTED', 'ARRIVED_PICKUP', 'PICKED_UP', 'IN_TRANSIT', 'ARRIVED_DROPOFF'] },
      },
      select: { id: true },
    });

    if (activeOrder) {
      this.server.to(`order:${activeOrder.id}`).emit('driver:location', {
        orderId: activeOrder.id,
        driverId: client.driverId,
        lat: data.lat,
        lng: data.lng,
        heading: data.heading,
        timestamp: new Date().toISOString(),
      });
    }

    this.server.to('admin:room').emit('driver:location', {
      driverId: client.driverId,
      lat: data.lat,
      lng: data.lng,
      timestamp: new Date().toISOString(),
    });
  }

  emitOrderStatusUpdate(order: Order) {
    const payload = {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      updatedAt: new Date().toISOString(),
    };

    this.server.to(`order:${order.id}`).emit('order:status', payload);

    if (order.merchantId) {
      this.server.to(`user:${order.merchantId}`).emit('order:status', payload);
    }

    this.server.to('admin:room').emit('order:status', payload);
  }

  emitNewOrderToDriver(driverId: string, order: Partial<Order>) {
    this.server.to(`driver:${driverId}`).emit('order:new', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      pickupAddress: order.pickupAddressLine,
      dropoffAddress: order.dropoffAddressLine,
      deliveryType: order.deliveryType,
      totalAmount: order.totalAmount,
    });
  }

  emitWithdrawalStatusUpdate(userId: string, data: Record<string, unknown>) {
    this.server.to(`user:${userId}`).emit('withdrawal:status', data);
  }
}
