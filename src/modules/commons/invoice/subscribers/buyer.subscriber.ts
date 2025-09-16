import { v4 as uuidv4 } from "uuid";
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import BuyerEntity from "src/modules/commons/invoice/entities/buyer.entity";

// @Injectable()
@EventSubscriber()
export class BuyerSubscriber implements EntitySubscriberInterface<BuyerEntity> {
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof BuyerEntity {
    return BuyerEntity;
  }

  async beforeInsert(event: InsertEvent<BuyerEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log("====event.entity.createdBy====", event.entity.createdBy);

    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<BuyerEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
    console.log("====event.entity.updatedBy====", event.entity.updatedBy);
  }
}
