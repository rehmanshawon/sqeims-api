import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { RoleService } from "./services/role.service";
import { RoleController } from "./controllers/role.controller";
import RoleEntity from "./entities/role.entity";
import { RoleSubscriber } from "./subscribers/role.subscriber";
import { PermissionService } from "./services/permission.service";
import { PermissionController } from "./controllers/permission.controller";
import PermissionEntity from "./entities/permission.entity";
import { PermissionSubscriber } from "./subscribers/permission.subscriber";
import { RoleSeedService } from "./services/role-seed.service";
import { CacheACLEvent } from "./events/cache-acl.event";
// import UserEntity from '../users/entities/user.entity';

@Module({
  imports: [TypeOrmModule.forFeature([RoleEntity, PermissionEntity])], //UserEntity
  providers: [
    RoleService,
    RoleSeedService,
    RoleSubscriber,
    PermissionService,
    PermissionSubscriber,
    CacheACLEvent
  ],
  controllers: [RoleController, PermissionController],
  exports: [RoleService, PermissionService],
})
export class RoleModule {}
