import { Logger } from "@nestjs/common";
import { OnEvent } from "@nestjs/event-emitter";
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";

import { Server } from "socket.io";
import { NOTIFICATION } from "../constants/in-app-notification.constants";
import { InjectRepository } from "@nestjs/typeorm";
import InAppNotificationEntity from "../entities/in-app-notification.entity";
import { Repository } from "typeorm";
import { AuthService } from "src/modules/auth/services/auth.service";
import { InAppNotificationEvent } from "../dto/in-app-notification.dto";
import { RedisCacheService } from "src/shared/services/redis-cache.service";
import { HelperConfigService } from 'src/shared/services/helper-config.service';


@WebSocketGateway({
  cors: {
    origin: true, // Temporary setting, to be overridden in afterInit
    credentials: true,
  }
})
export class NotificationGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(NotificationGateway.name);
  constructor(
    @InjectRepository(InAppNotificationEntity)
    private readonly notificationRepository: Repository<InAppNotificationEntity>,
    private readonly authService: AuthService,
    private readonly redisCacheService: RedisCacheService,
    private readonly helperConfigService: HelperConfigService
  ) {}
  @WebSocketServer() io: Server;

  afterInit() {
    this.logger.log("Initialized");
    const cspDirectives = Object.entries(this.helperConfigService.cspConfig.cspDirectives)
    .map(([key, values]) => `${key.replace(/[A-Z]/g, m => '-' + m.toLowerCase())} ${values.join(' ')}`)
    .join('; ');
    // Dynamically set CORS origin after initialization
    this.io.engine.on('headers', (headers, req) => {
      const origin = req.headers.origin;
      if (this.helperConfigService.cdConfig.allowedOrigins.has(origin)) {
        headers['Access-Control-Allow-Origin'] = origin;
      } else {
        headers['Access-Control-Allow-Origin'] = 'null';
      }
       // Set additional headers such as CSP
       headers['Content-Security-Policy'] = cspDirectives;
    });
  }

  async handleConnection(client: any, ...args: any[]) {
    const { sockets } = this.io.sockets;
    const token = client?.handshake?.headers?.authorization;
    if (!token) return;
    const decoded = await this.authService.verifyAsync(token);
    const user = await this.authService.getUserById(decoded.id);
    if (!user) return;
    this.logger.log(`Client id: ${client.id} connected for user ${user.id}`);
    const userClients = await this.redisCacheService.get(`socket-user-${user.id}`) || [];
    this.redisCacheService.set(`socket-user-${user.id}`, [...userClients, client.id]);
    this.redisCacheService.set(`socket-client-${client.id}`, user.id);
    this.logger.debug(`Number of connected clients: ${sockets.size}`);
  }

  async handleDisconnect(client: any) {
    const userId = await this.redisCacheService.get(`socket-client-${client.id}`);
    const userClients = await this.redisCacheService.get(`socket-user-${userId}`) || [];
    this.redisCacheService.set(`socket-user-${userId}`, userClients.filter((c)=> c!==client.id));
    this.redisCacheService.del(`socket-client-${client.id}`);
    this.logger.log(`Cliend id:${client.id} disconnected`);
  }

  @SubscribeMessage("get-notification-count")
  async handlePing(client: any, data: any) {
    this.logger.log(`Message received from client id: ${client.id}`);
    this.logger.debug(`Payload: ${data}`);
    const userId =  await this.redisCacheService.get(`socket-client-${client.id}`);
    await this.handleCount({userId}, [client.id]);
  }

  @OnEvent(NOTIFICATION, { async: true })
  async handle(data: InAppNotificationEvent): Promise<void> {
    const userClients = await this.redisCacheService.get(`socket-user-${data.userId}`);
    await this.handleCount(data, userClients);
  }
  async handleCount(data: InAppNotificationEvent, clients: string[]){
    const count = await this.notificationRepository.createQueryBuilder('notification')
      .select('notification.isRead', 'status')
      .addSelect('COUNT(*)', 'count')
      .where("notification.receiverId = :receiverId", { receiverId: data.userId })
      .groupBy('notification.isRead')
      .getRawMany();
    const notificationCount = {
      read: Number(count.find(({status})=>status===1)?.count) || 0,
      unread: Number(count.find(({status})=>status===0)?.count) || 0,
    }
    clients?.forEach((clientId)=>{
      this.io.to(clientId).emit('notification-count', notificationCount);
    });
  }
}
