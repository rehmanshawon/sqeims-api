import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import UserEntity from "../users/entities/user.entity";
import NotificationEntity from "./entities/notification.entity";
import { Notification2Service } from "./services/notification2.service";
import { NotificationController } from "./controllers/notification.controller";
import { NotificationSubscriber } from "./subscribers/notification.subscriber";
import { NotificationGateway } from "./gateways/notification.gateway";
import { InAppNotificationController } from "./controllers/in-app-notification.controller";
import { InAppNotificationService } from "./services/in-app-notification.service";
import InAppNotificationEntity from "./entities/in-app-notification.entity";
import { AuthModule } from "../auth/auth.module";
import { SharedModule } from "src/shared/shared.module";
import RoleEntity from "../role/entities/role.entity";
import DepartmentEntity from "../commons/department/entities/department.entity";
import InvoiceEntity from "../commons/invoice/entities/invoice.entity";
import { BullModule } from "@nestjs/bull";
import { NotificationProcessor } from "./processor/NotificationProcessor";
import { SchedulerService } from "./schedulers/scheduler.service";
import AuditTrailMasterEntity from "../commons/audit/entities/auditMaster.entity";

@Module({
  imports: [
    forwardRef(()=>AuthModule),
    forwardRef(()=>SharedModule),
    TypeOrmModule.forFeature([NotificationEntity, UserEntity, RoleEntity, DepartmentEntity, InvoiceEntity, InAppNotificationEntity, AuditTrailMasterEntity]),
    BullModule.registerQueue({
      name: 'notification-queue',
    }),
  ],
  providers: [Notification2Service, NotificationSubscriber, NotificationGateway, InAppNotificationService, NotificationProcessor,SchedulerService],
  controllers: [NotificationController, InAppNotificationController],
  exports: [Notification2Service, InAppNotificationService, BullModule],
})
export class NotificationModule {}
