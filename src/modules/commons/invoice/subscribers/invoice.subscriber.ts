import { v4 as uuidv4 } from "uuid";
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";

// @Injectable()
@EventSubscriber()
export class InvoicceSubscriber
  implements EntitySubscriberInterface<InvoiceEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof InvoiceEntity {
    return InvoiceEntity;
  }

  async beforeInsert(event: InsertEvent<InvoiceEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log(
      "invoice ====event.entity.createdBy====",
      event.entity.createdBy,
    );

    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<InvoiceEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
    console.log("====event.entity.updatedBy====", event.entity.updatedBy);
  }
}
