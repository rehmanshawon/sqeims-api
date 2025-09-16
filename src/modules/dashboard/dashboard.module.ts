import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { DashboardService } from "./services/dashboard.service";
import { DashboardController } from "./controllers/dashboard.controller";
import { UtilsService } from "../utils/utils.service";
import { UtilsModule } from "../utils/utils.module";
import { RoleModule } from "../role/role.module";
import { InvoiceTypeService } from "../commons/sqeims-core/services/invoice-type.service";
import { SqeimsCoreModule } from "../commons/sqeims-core/sqeims-core.module";
import AuditTrailEntity from "../commons/audit/entities/auditDetails.entity";
import AuditTrailMasterEntity from "../commons/audit/entities/auditMaster.entity";
import { CommonsModule } from "../commons/commons.module";
import DepartmentEntity from "../commons/department/entities/department.entity";

@Module({
  imports: [
    UtilsModule,
    CommonsModule,
    TypeOrmModule.forFeature([
      AuditTrailEntity,
      DepartmentEntity,
      AuditTrailMasterEntity,
      InvoiceTypeService,
      UtilsService,
    ]),
    SqeimsCoreModule,
    RoleModule,
  ],
  providers: [DashboardService],
  exports: [DashboardService],
  controllers: [DashboardController],
})
export class DashboardModule {}
