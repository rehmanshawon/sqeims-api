import { Global, Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";
import { HttpModule } from "@nestjs/axios";
import { dataSourceOptions } from "src/db/data-source";
import { HttpUtil } from "./services/http-util.service";
import { HelperConfigService } from "./services/helper-config.service";

const providers = [
  HelperConfigService,
  HttpUtil
];
@Global()
@Module({
  providers,
  imports: [
    ConfigModule,
    HttpModule
  ],
  exports: [
    ConfigModule,
    HelperConfigService,
    HttpUtil
  ],
})
export class SharedModule {}
