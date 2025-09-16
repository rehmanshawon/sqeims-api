import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  // UpdateEvent,
} from "typeorm";
import NotificationEntity from "../entities/notification.entity";
import { ClsService } from "nestjs-cls";

// @Injectable()
@EventSubscriber()
export class NotificationSubscriber
  implements EntitySubscriberInterface<NotificationEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof NotificationEntity {
    return NotificationEntity;
  }

  async beforeInsert(event: InsertEvent<NotificationEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
  }

  async beforeUpdate(event: UpdateEvent<NotificationEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
  }
}
