// import { Injectable } from '@nestjs/common';

import { v4 as uuidv4 } from "uuid";
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import InvoiceDetailsEntity from "src/modules/commons/invoice/entities/invoice-details.entity";

// @Injectable()
@EventSubscriber()
export class InvoicceDetailsSubscriber
  implements EntitySubscriberInterface<InvoiceDetailsEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof InvoiceDetailsEntity {
    return InvoiceDetailsEntity;
  }

  async beforeInsert(event: InsertEvent<InvoiceDetailsEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log(
      "invoice details ====event.entity.createdBy====",
      event.entity.createdBy,
    );

    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<InvoiceDetailsEntity>): Promise<void> {
    if(event?.entity?.updatedBy){
      event.entity.updatedBy = this.cls.get("userId");
      console.log("====event.entity.updatedBy====", event.entity.updatedBy);
    }
  }
}
