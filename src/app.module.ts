import { Logger, MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { EventEmitterModule } from "@nestjs/event-emitter";
import { join } from "path";
import { SharedModule } from "./shared/shared.module";
import { AuthModule } from "./modules/auth/auth.module";
import { UsersModule } from "./modules/users/users.module";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ResourceModule } from "./modules/resource/resource.module";
import { AccessControlModule, RolesBuilder } from "nest-access-control";
import { RoleModule } from "./modules/role/role.module";
import { RoleService } from "./modules/role/services/role.service";
import { NotificationModule } from "./modules/notification/notification.module";
import { LoggerMiddleware } from "./common/middlewares/logger.middleware";
import { UserInterceptor } from "./common/interceptors/user.interceptor";
import { ClsModule } from "nestjs-cls";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { InvoiceModule } from "./modules/invoice/invoices.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { SqeimsCoreModule } from "./modules/commons/sqeims-core/sqeims-core.module";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AllExceptionsFilter } from "./common/filters/all-exception.filter";
import { GlobalInterceptor } from "./common/interceptors/global.interceptor";
import { SftpModule } from "./modules/sftp/sftp.module";
import { RequestTimeMiddleware } from "./common/middlewares/request-time.middleware";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { SettingModule } from "./modules/commons/setting/setting.module";
import { UtilsModule } from "./modules/utils/utils.module";
import { ScheduleModule } from "@nestjs/schedule";
import { DataMappingModule } from "./modules/data_mapping/data_mapping.module";
import AuditTrailEntity from "./modules/commons/audit/entities/auditDetails.entity";
import { DepartmentModule } from "./modules/commons/department/department.module";
import { IrbmModule } from "./modules/commons/irbm/irbm.module";
import { CommonsModule } from "./modules/commons/commons.module";
import { BusinessAppsModule } from './modules/commons/business-apps/businessApps.module';
import { BusinessAppActivityModule } from "./modules/commons/business-app-activity/business-app-activity.module";
import { BusinessAppActivityInterceptor } from "./common/interceptors/business-app-activity.interceptor";
import { BullModule } from "@nestjs/bull";
import { dataSourceOptions } from "./db/data-source";
import { AzureStorageModule } from "./modules/azure_blob/azure-storage.module";
import { AzureStorageService } from "./modules/azure_blob/azure-storage.service";
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { StorageAdapterModule } from "./modules/storage_adapter/storage-adapter.module";
import { SchedulerService } from "./modules/queue/services/scheduler.service";
import { QueueModule } from "./modules/queue/queue.module";
import { SftpClientModule } from "./modules/sftp_client/sftpclient.module";
//import { StorageController } from "./modules/storage_adapter/storage.controller";


@Module({
  imports: [
    StorageAdapterModule.forRootAsync(),
    TypeOrmModule.forRoot(dataSourceOptions),
    SharedModule,
    RoleModule,
    BusinessAppsModule,
    BusinessAppActivityModule,
    AuthModule,
    UsersModule,
    DashboardModule,

    IrbmModule,
    NotificationModule,
    SettingModule,
    UtilsModule,
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    EventEmitterModule.forRoot(),
    ResourceModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, "..", "uploads"),
      exclude: ["/api*"],
    }),
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    SqeimsCoreModule,
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([AuditTrailEntity]),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => {
        //if only redis server support host and port
        const redisOptObj = {
          host: configService.get("REDIS_HOST"),
          port: configService.get("REDIS_PORT"),
        }
        const password = configService.get("REDIS_PASSWORD");
        //if redis server have password 
        if (password && password != '') {
          redisOptObj['password'] = password
          redisOptObj['tls'] = {
            rejectUnauthorized: false,
          };
        }

        const options = {
          redis: redisOptObj,
        }
        console.log('===[app] module [BULL] options====', redisOptObj)
        return options;
      },
      inject: [ConfigService],
    }),
    DepartmentModule,
    ...(process.env.SFTP_CLIENT && process.env.SSH_CLIENT_HOST && process.env.REDIS_HOST
      ? [SftpClientModule]
      : []),
    IrbmModule,
    DataMappingModule,
    // ExcelUploadModule,
    CommonsModule,
    AccessControlModule.forRootAsync({
      imports: [RoleModule],
      inject: [RoleService],
      useFactory: async (roleService: RoleService): Promise<RolesBuilder> => {
        return await roleService.mapRolesWithPermissions();
      },
    }),
    // ...(process.env.AZURE_STORAGE_ACCOUNT_NAME && process.env.AZURE_STORAGE_ACCOUNT_KEY
    //   ? [AzureStorageModule.forRootAsync()]
    //   : []),
    ThrottlerModule.forRoot([{
      ttl: parseInt(process.env.THROTTLER_TTL),
      limit: parseInt(process.env.THROTTLER_LIMIT),
    }]),
    InvoiceModule,
    QueueModule,
  ],
  controllers: [AppController],
  // providers: [AppService, RoleService]
  providers: [
    AppService,
    Logger,
    { provide: APP_INTERCEPTOR, useClass: BusinessAppActivityInterceptor },
    { provide: APP_INTERCEPTOR, useClass: UserInterceptor },
    { provide: APP_INTERCEPTOR, useClass: GlobalInterceptor },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    SchedulerService
  ],

})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggerMiddleware, RequestTimeMiddleware).forRoutes("*");
  }
}
console.log("join(__dirname===", join(__dirname, "..", "uploads"));
