import { Global, Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { SettingService } from "./services/setting.service";
import { SettingController } from "./controllers/setting.controller";
import SettingEntity from "./entities/setting.entity";
import { SettingSubscriber } from "./subscribers/setting.subscriber";

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([SettingEntity])],
  providers: [SettingService, SettingSubscriber],
  controllers: [SettingController],
  exports: [SettingService],
})
export class SettingModule {}
