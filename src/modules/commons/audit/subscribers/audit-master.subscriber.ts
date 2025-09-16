import {
    DataSource,
    EntitySubscriberInterface,
    EventSubscriber,
    InsertEvent,
    UpdateEvent,
  } from "typeorm";
  import { ClsService } from "nestjs-cls";
  import { v4 as uuidv4 } from "uuid";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
  // @Injectable()
  @EventSubscriber()
  export class AuditTrailMasterSubscriber
    implements EntitySubscriberInterface<AuditTrailMasterEntity>
  {
    constructor(
      dataSource: DataSource,
      private readonly cls: ClsService,
    ) {
      dataSource.subscribers.push(this);
    }
  
    listenTo(): typeof AuditTrailMasterEntity {
      return AuditTrailMasterEntity;
    }
  
    async beforeInsert(event: InsertEvent<AuditTrailMasterEntity>): Promise<void> {
      event.entity.createdBy = this.cls.get("userId");
      console.log("====event.entity.createdBy====", event.entity.createdBy);
      event.entity.uuid = uuidv4();
    }
  
    async beforeUpdate(event: UpdateEvent<AuditTrailMasterEntity>): Promise<void> {
      event.entity.updatedBy = this.cls.get("userId");
      console.log("====event.entity.updatedBy====", event.entity.updatedBy);
    }
  }
  