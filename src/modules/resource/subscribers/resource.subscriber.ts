import { v4 as uuidv4 } from "uuid";
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  // UpdateEvent,
} from "typeorm";
import ResourceEntity from "../entities/resource.entity";
import { ClsService } from "nestjs-cls";

// @Injectable()
@EventSubscriber()
export class ResourceSubscriber
  implements EntitySubscriberInterface<ResourceEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof ResourceEntity {
    return ResourceEntity;
  }

  async beforeInsert(event: InsertEvent<ResourceEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<ResourceEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
  }
}
