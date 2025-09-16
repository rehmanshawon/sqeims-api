// import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  // UpdateEvent,
} from "typeorm";
import SettingEntity from "../entities/setting.entity";
import { ClsService } from "nestjs-cls";
import { v4 as uuidv4 } from "uuid";

// @Injectable()
@EventSubscriber()
export class SettingSubscriber
  implements EntitySubscriberInterface<SettingEntity>
{
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof SettingEntity {
    return SettingEntity;
  }

  async beforeInsert(event: InsertEvent<SettingEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    event.entity.uuid = uuidv4();
  }

  async beforeUpdate(event: UpdateEvent<SettingEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
  }
}
