// import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  // UpdateEvent,
} from "typeorm";
import PermissionEntity from "../entities/permission.entity";
import { ClsService } from "nestjs-cls";
import { v4 as uuidv4 } from "uuid";

// @Injectable()
@EventSubscriber()
export class PermissionSubscriber
  implements EntitySubscriberInterface<PermissionEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof PermissionEntity {
    return PermissionEntity;
  }

  async beforeInsert(event: InsertEvent<PermissionEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    event.entity.uuid = uuidv4();
    // console.log('====event.entity.createdBy====',event.entity.createdBy);
  }

  async beforeUpdate(event: UpdateEvent<PermissionEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
    // console.log('====event.entity.updatedBy====',event.entity.updatedBy);
  }
}
