// import { Injectable } from '@nestjs/common';
import {
  DataSource,
  EntitySubscriberInterface,
  EventSubscriber,
  InsertEvent,
  UpdateEvent,
} from "typeorm";
import { ClsService } from "nestjs-cls";
import UserEntity from "../entities/user.entity";
import {GeneratorService} from "../../../shared/services/generator.service";

// @Injectable()
@EventSubscriber()
export class UserSubscriber implements EntitySubscriberInterface<UserEntity> {
  constructor(
    dataSource: DataSource,
    private readonly cls: ClsService,
  ) {
    dataSource.subscribers.push(this);
  }

  listenTo(): typeof UserEntity {
    return UserEntity;
  }

  async beforeInsert(event: InsertEvent<UserEntity>): Promise<void> {
    event.entity.createdBy = this.cls.get("userId");
    console.log("====event.entity.createdBy====", event.entity.createdBy);
    // console.log('>>>>UserSubscriber:beforeInsert()',event);
    if (event.entity?.password) {
      event.entity.password = await GeneratorService.generateHash(
        event.entity.password,
      );
    } else {
      //set a default password:
      // let randomNewPass = 'password'; //await GeneratorService.generateRandomString(8);
      const randomNewPass = await GeneratorService.generateRandomString(8);
      // event.entity.rawPassword = randomNewPass?randomNewPass:'password';
      event.entity.password = await GeneratorService.generateHash(
        randomNewPass ? randomNewPass : "password",
      );
    }
  }

  async beforeUpdate(event: UpdateEvent<UserEntity>): Promise<void> {
    event.entity.updatedBy = this.cls.get("userId");
    console.log("====event.entity.updatedBy====", event.entity.updatedBy);

    // console.log('>>>>UserSubscriber:beforeUpdate()',event.entity?.password);
    // if (event.entity?.password && event.entity.password !== event.databaseEntity.password) {
    if (event.entity?.password && event.entity.password) {
      event.entity.password = await GeneratorService.generateHash(
        event.entity.password,
      );
    }

    // if (event.entity?.rawPassword && event.entity.rawPassword) {
    // 	event.entity.rawPassword = event.entity.rawPassword;
    // }
  }
}
