// import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
  // UpdateEvent,
} from "typeorm";
import RoleEntity from "../entities/role.entity";
import { ClsService } from "nestjs-cls";
import { v4 as uuidv4 } from "uuid";

// @Injectable()
@EventSubscriber()
export class RoleSubscriber implements EntitySubscriberInterface<RoleEntity> {
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof RoleEntity {
    return RoleEntity;
  }

  async beforeInsert(event: InsertEvent<RoleEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    event.entity.uuid = uuidv4();
    // if (event.entity.roleId) {
    // console.log('>>>>event',event);
    // event.entity.roleId = await GeneratorService.generateRandomString(15);
    // }
  }

  async beforeUpdate(event: UpdateEvent<RoleEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
  }
}
