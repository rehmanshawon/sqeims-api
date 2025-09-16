import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import { v4 as uuidv4 } from "uuid";
import AuditTrailEntity from "src/modules/commons/audit/entities/auditDetails.entity";

// @Injectable()
@EventSubscriber()
export class AuditTrailSubscriber
  implements EntitySubscriberInterface<AuditTrailEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof AuditTrailEntity {
    return AuditTrailEntity;
  }

  async beforeInsert(event: InsertEvent<AuditTrailEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log("====event.entity.createdBy====", event.entity.createdBy);
    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<AuditTrailEntity>): Promise<void> {
    if (event?.entity) {
      event.entity.updatedBy = this.cls.get("userId");
      console.log("====event.entity.updatedBy====", event.entity.updatedBy);
    }
  }
}
