import { v4 as uuidv4 } from "uuid";
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import ShippingEntity from "src/modules/commons/invoice/entities/shipping.entity";

// @Injectable()
@EventSubscriber()
export class ShippingSubscriber implements EntitySubscriberInterface<ShippingEntity> {
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof ShippingEntity {
    return ShippingEntity;
  }

  async beforeInsert(event: InsertEvent<ShippingEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log("====event.entity.createdBy====", event.entity.createdBy);

    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<ShippingEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
    console.log("====event.entity.updatedBy====", event.entity.updatedBy);
  }
}
