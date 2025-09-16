import { Module, forwardRef } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import UserEntity from "./entities/user.entity";
import { UserService } from "./services/user.service";
import { UserController } from "./controllers/user.controller";
import { UserSubscriber } from "./subscribers/user.subscriber";
import RoleEntity from "../role/entities/role.entity";
import { RoleModule } from "../role/role.module";
import { NotificationModule } from "../notification/notification.module";
import DepartmentEntity from "../commons/department/entities/department.entity";

@Module({
  imports: [forwardRef(() => NotificationModule), TypeOrmModule.forFeature([UserEntity, RoleEntity, DepartmentEntity]), RoleModule],
  providers: [UserService, UserSubscriber],
  exports: [UserService],
  controllers: [UserController],
})
export class UsersModule { }
