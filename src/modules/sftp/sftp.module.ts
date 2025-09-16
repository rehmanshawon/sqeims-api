// import { Module, forwardRef } from "@nestjs/common";
// import { SchedulerService } from "./services/scheduler.service";
// import { BullModule } from "@nestjs/bull";
// import { SftpService } from "./services/sftp.service";
// import {
//   QUEUE_CHECK_DOCUMENT,
//   QUEUE_SFTP_INVOICE,
//   QUEUE_SEND_DOCUMENT,
// } from "./constants/scheduler.constants";
// import { ParseInvoiceProcessor } from "./processors/parse-invoice.processor";
// import { SftpModule as NestSFTPModule } from "nest-sftp";
// import { ConfigModule, ConfigService } from "@nestjs/config";
// import { SendDocumentProcessor } from "./processors/send-document.processor";
// import { CheckDocumentProcessor } from "./processors/check-document.processor";
// import { SharedModule } from "src/shared/shared.module";
// import { TypeOrmModule } from "@nestjs/typeorm";
// import InvoiceEntity from "../commons/invoice/entities/invoice.entity";
// import { CommonsModule } from "../commons/commons.module";
// import AuditTrailMasterEntity from "../commons/audit/entities/auditMaster.entity";
// import { InvoiceService } from "../commons/invoice/services/invoice.service";
// import { ModifySFTPFileProcessor } from "./processors/modify-sftp-file.processor";
// import { FileParserService } from "../commons/invoice/services/file-parser.service";
// import { SqeimsCoreModule } from "../commons/sqeims-core/sqeims-core.module";
// import { DepartmentModule } from "../commons/department/department.module";
// import { InvoiceModule } from "../invoice/invoices.module";
// import { ParserService } from "./services/parser.service";
// import { StatusUpdateProcessor } from "./processors/status-update.processor";
// import { SftpController } from "./controllers/sftp.controller";
// import InvoiceOriginalPayloadEntity from "../commons/invoice/entities/invoice-original-payload.entity";
// import { AzureStorageService } from "../azure_blob/azure-storage.service";
// import { AzureStorageModule } from "../azure_blob/azure-storage.module";
// @Module({
//   imports: [
//     forwardRef(() => InvoiceModule),
//     forwardRef(() => CommonsModule),
//     forwardRef(() => SharedModule),
//     forwardRef(() => DepartmentModule),
//     TypeOrmModule.forFeature([AuditTrailMasterEntity, InvoiceEntity, InvoiceOriginalPayloadEntity]),
//     BullModule.registerQueue({
//       name: QUEUE_SFTP_INVOICE,
//     }),
//     BullModule.registerQueue({
//       name: QUEUE_SEND_DOCUMENT,
//     }),
//     BullModule.registerQueue({
//       name: QUEUE_CHECK_DOCUMENT,
//     }),
//     NestSFTPModule.forRootAsync(
//       {
//         useFactory: (configService: ConfigService) => {
//           console.log("SSH_HOST", configService.get("SSH_HOST"));
//           const result = {
//             host: configService.get("SSH_HOST"),
//             port: configService.get("SSH_PORT"),
//             username: configService.get("SSH_USER_NAME"),
//           };
//           if (configService.get("SFTP_SSH_KEY")) {
//             result["privateKey"] = atob(configService.get("SFTP_SSH_KEY"));
//           } else if (configService.get("SSH_PASSWORD")) {
//             result["password"] = configService.get("SSH_PASSWORD");
//           }
//           return result;
//         },
//         inject: [ConfigService],
//         imports: [ConfigModule],
//       },
//       false,
//     ),
//     SqeimsCoreModule,


//   ],
//   providers: [
//     SchedulerService,
//     SftpService,
//     ParseInvoiceProcessor,
//     SendDocumentProcessor,
//     CheckDocumentProcessor,
//     StatusUpdateProcessor,
//     InvoiceService,
//     FileParserService,
//     ModifySFTPFileProcessor,
//     ParserService,

//   ],
//   exports: [BullModule, ParserService, SftpService],
//   controllers: [SftpController],
// })
// export class SftpModule { }
import { Module, forwardRef } from "@nestjs/common";
import { SftpService } from "./services/sftp.service";
import { SftpModule as NestSFTPModule, SftpClientService } from "nest-sftp";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { InvoiceModule } from "../invoice/invoices.module";
import { SftpController } from "./controllers/sftp.controller";
import { SftpProcess } from "./entities/sftp-process.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { SftpProcessService } from "./services/sftp-process.service";
import { BullModule } from "@nestjs/bull";
import { QueueModule } from "../queue/queue.module";
@Module({
  imports: [
    forwardRef(() => InvoiceModule),
    TypeOrmModule.forFeature([SftpProcess]),
    // forwardRef(() => QueueModule),
    NestSFTPModule.forRootAsync(
      {
        useFactory: (configService: ConfigService) => {
          console.log("SSH_HOST", configService.get("SSH_HOST"));
          const result = {
            host: configService.get("SSH_HOST"),
            port: configService.get("SSH_PORT"),
            username: configService.get("SSH_USER_NAME"),
          };
          if (configService.get("SFTP_SSH_KEY")) {
            result["privateKey"] = atob(configService.get("SFTP_SSH_KEY"));
          } else if (configService.get("SSH_PASSWORD")) {
            result["password"] = configService.get("SSH_PASSWORD");
          }
          return result;
        },
        inject: [ConfigService],
        imports: [ConfigModule],
      },
      false,
    ),
  ],
  providers: [
    SftpService,
    SftpProcessService,

  ],
  exports: [SftpService, SftpProcessService,],
  controllers: [SftpController],
})
export class SftpModule { }
