import { Global, Module } from "@nestjs/common";
import { CacheModule } from "@nestjs/cache-manager";
import { HelperConfigService } from "./services/helper-config.service";
import { ConfigModule } from "@nestjs/config";
import * as redisStore from "cache-manager-ioredis";
import { RedisCacheService } from './services/redis-cache.service';
import { NotificationService } from "./services/notification.service";
import { GeneratorService } from "./services/generator.service";
import { TypeOrmModule } from "@nestjs/typeorm";
import { MulterModule } from "@nestjs/platform-express/multer";
import { PdfConfigService } from "./services/pdfConfig.service";
import { UtilsService } from "./services/utils.service";
import { ValidationService } from "./services/validation.service";
import { LoggerService } from "./services/logger.service";
import { dataSourceOptions } from "../db/data-source";
import { HttpModule } from "@nestjs/axios";
import { AuthTokenCheckerService } from "./services/auth-token-checker.service";
import { AuthModule } from "src/modules/auth/auth.module";
import UserAuthToken from "src/modules/auth/entities/user-auth-token.entity";

const providers = [
  HelperConfigService,
  RedisCacheService,
  NotificationService,
  GeneratorService,
  PdfConfigService,
  UtilsService,
  ValidationService,
  LoggerService,
  AuthTokenCheckerService
];
@Global()
@Module({
  providers,
  imports: [
    ConfigModule,
    AuthModule,
    TypeOrmModule.forFeature([UserAuthToken]),
    CacheModule.registerAsync<any>({
      isGlobal: true,
      imports: [ConfigModule],
      useFactory: async (helperConfigService: HelperConfigService) => {
        try {
          const options = {
              host: helperConfigService.getString('REDIS_HOST'),
              port: +helperConfigService.getString('REDIS_PORT'),
              ttl: 3600,
          };
          const password = helperConfigService.getString("REDIS_PASSWORD");
          if (password && password != '') {
            options['password'] = password
            options['tls'] = {
              rejectUnauthorized: false,
            };
          }
          const store = await redisStore.create(options);
          console.log('===[shared] module [CACHE] options====', options)
          return { store }
        } catch (error) {
          console.error('Error setting up Redis store', error);
          throw error;
        }
      },
      inject: [HelperConfigService],
    }),

    MulterModule.register({ dest: "./upload" }),
    HttpModule
  ],
  exports: [
    ConfigModule,
    RedisCacheService,
    HelperConfigService,
    NotificationService,
    GeneratorService,
    PdfConfigService,
    UtilsService,
    ValidationService,
    LoggerService,
    AuthTokenCheckerService
  ],
})
export class SharedModule { }
