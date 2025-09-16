import { v4 as uuidv4 } from "uuid";
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import SupplierEntity from "src/modules/commons/invoice/entities/supplier.entity";

// @Injectable()
@EventSubscriber()
export class SupplierSubscriber implements EntitySubscriberInterface<SupplierEntity> {
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof SupplierEntity {
    return SupplierEntity;
  }

  async beforeInsert(event: InsertEvent<SupplierEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log("====event.entity.createdBy====", event.entity.createdBy);

    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<SupplierEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
    console.log("====event.entity.updatedBy====", event.entity.updatedBy);
  }
}
