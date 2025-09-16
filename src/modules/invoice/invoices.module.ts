import { Module, forwardRef } from "@nestjs/common";
import { getRepositoryToken, TypeOrmModule } from "@nestjs/typeorm";

import { InvoiceController } from "./controllers/invoice.controller";
import { InvoicceSubscriber } from "../commons/invoice/subscribers/invoice.subscriber";
import { InvoicceDetailsSubscriber } from "../commons/invoice/subscribers/invoiceDetails.subcriber";
import { UtilsService } from "../utils/utils.service";
import { UtilsModule } from "../utils/utils.module";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { PdfInvoiceService } from "./services/pdf-invoice.service";
import { NotificationModule } from "../notification/notification.module";
import { SettingService } from "../commons/setting/services/setting.service";
import { ICsvToDtoParser } from "./abstracts/csv-to-dto-parser.service.abstract";
import { CsvToDtoParser } from "./services/csv-to-dto-parser.service";
import { SqeimsCoreModule } from "../commons/sqeims-core/sqeims-core.module";
import { InvoiceExcelService } from "./services/invoice-excel.service";
import { RoleModule } from "../role/role.module";
import { BuyerSubscriber } from "../commons/invoice/subscribers/buyer.subscriber";
import { SupplierSubscriber } from "../commons/invoice/subscribers/supplier.subsriber";
import { ShippingSubscriber } from "../commons/invoice/subscribers/shipping.subscriber";
import { ResourceService } from "../resource/services/resource.service";
import { CountryService } from "../commons/sqeims-core/services/country.service";
import { ResourceModule } from "../resource/resource.module";
import ResourceEntity from "../resource/entities/resource.entity";
import CountryEntity from "../commons/sqeims-core/entities/country.entity";
import { SharedModule } from "src/shared/shared.module";
import StateEntity from "../commons/sqeims-core/entities/state.entity";
import { DataMappingService } from "../data_mapping/services/data_mapping.service";
import { DataMappingModule } from "../data_mapping/data_mapping.module";
import DataMappingEntity from "../data_mapping/entities/data-mapping.entity";
import { SchedulerService } from "../commons/invoice/schedulers/scheduler.service";
import { AcceptedInvoiceService } from "../commons/invoice/services/accept-invoice.service";
import { CommonsModule } from "../commons/commons.module";
import { InvoiceService } from "../commons/invoice/services/invoice.service";
import { BuyerService } from "../commons/invoice/services/buyer.service";
import { SupplierService } from "../commons/invoice/services/supplier.service";
import { ShippingService } from "../commons/invoice/services/shipping.service";
import AuditTrailEntity from "../commons/audit/entities/auditDetails.entity";
import AuditTrailMasterEntity from "../commons/audit/entities/auditMaster.entity";
import BuyerEntity from "../commons/invoice/entities/buyer.entity";
import InvoiceDetailsEntity from "../commons/invoice/entities/invoice-details.entity";
import InvoiceEntity from "../commons/invoice/entities/invoice.entity";
import ShippingEntity from "../commons/invoice/entities/shipping.entity";
import SupplierEntity from "../commons/invoice/entities/supplier.entity";
import { InvoiceDetailsService } from "../commons/invoice/services/invoice-details.service";
import { ConsolidatedBuyersAddressValidator } from "../commons/invoice/validator/buyer.address.consolidated.validator";
import { ConsolidatedBuyersContactNumberValidator } from "../commons/invoice/validator/buyerContactNumberInConsolidation.validator";
import { BuyersDetailsRequiredValidator } from "../commons/invoice/validator/buyerDetails.required.validator";
import { ConsolidatedBuyersEmailValidator } from "../commons/invoice/validator/buyerEmail.consolidated.validator";
import { ConsolidatedBuyersNameValidator } from "../commons/invoice/validator/buyerName.consolidated.validator";
import { BuyerRegNoValidator } from "../commons/invoice/validator/buyerRegistrationNo.validator";
import { ConsolidatedBuyersSstRegistrationValidator } from "../commons/invoice/validator/buyerSstRegistration.validator";
import { ConsolidatedBuyersTinValidator } from "../commons/invoice/validator/buyerTinInConsolidation.validator";
import { CompanyValidator } from "../commons/invoice/validator/company.validator";
import { DuplicationValidation } from "../commons/invoice/validator/duplication.validator";
import { ConsolidatedBuyersEInvoiceDateValidator } from "../commons/invoice/validator/eInvoiceDate.consolidated.validator";
import { InvoiceDetailsClassificationValidator } from "../commons/invoice/validator/invoiceDetails.classification.validator";
import { InvoiceTypeValidator } from "../commons/invoice/validator/invoiceType.validator";
import { IsUniqueConstraint } from "../commons/invoice/validator/is-unique.validator";
import { BuyerCountryForSelfInvoiceValidator } from "../commons/invoice/validator/selfInvoice.buyerCountry.validator";
import { SupplierCountryForSelfInvoiceValidator } from "../commons/invoice/validator/selfInvoice.supplierCountry.validator";
import { SupplierBusinessActivityRequiredValidator } from "../commons/invoice/validator/supplier.bussinessActivity.required.validator";
import { SupplierMsicCodeRequiredValidator } from "../commons/invoice/validator/supplier.msic.required.validator";
import { TaxTypeValidator } from "../commons/invoice/validator/tax-type.validator";
import { CommonUtility } from "../commons/invoice/utils/common.utility";
import { DepartmentModule } from "../commons/department/department.module";
import { IrbmModule } from "../commons/irbm/irbm.module";
import { AuditTrailService } from "../commons/audit/services/audit.service";
import { InvoiceTemplateService } from "./services/invoice-template.service";
import { ConsolidatedBuyersPostCodeValidator } from "../commons/invoice/validator/buyerPostCodeInConsolidation.validator";
import { ConsolidatedBuyersStateValidator } from "../commons/invoice/validator/buyerSateInConsolidation.validator";
import { ConsolidatedBuyersCityValidator } from "../commons/invoice/validator/buyerCityInConsolidation.validator";
import { ConsolidatedBuyersCountryValidator } from "../commons/invoice/validator/buyerCountryInConsolidation.validator";
import { ConsolidatedInvoiceValidator } from "../commons/invoice/validator/consolidation.validator";
import { FileParserService } from "../commons/invoice/services/file-parser.service";
import { IRBMRetryService } from "../commons/invoice/services/irbm-retry.service";
import { IRBMValidateService } from "../commons/invoice/services/irbm-validate.service";
import { SendEmailService } from "./services/email-for-failed-invoice.service";
import { ExcelUploadService } from './services/excel-upload.service';
//import { SftpModule } from "../sftp/sftp.module";
//import { ModifySFTPFileProcessor } from "../sftp/processors/modifySFTPFile.processor";
import InvoiceOriginalPayloadEntity from "../commons/invoice/entities/invoice-original-payload.entity";
import { InvoicePayloadService } from "../commons/invoice/services/invoice-payload.service";
import { InvoiceIO } from "./services/invoice-io.service";
import { InvoiceParser } from "./services/invoice-parser.service";
import { SftpProcess } from "../sftp/entities/sftp-process.entity";
import { SftpService } from "../sftp/services/sftp.service";
import { SftpProcessService } from "../sftp/services/sftp-process.service";
import { SftpClientService } from "nest-sftp";
import { SFTPClientService } from "../sftp_client/services/sftpclient.service";
import { ConfigService } from "@nestjs/config";
import { Repository } from "typeorm";

@Module({
  imports: [
    UtilsModule,
    IrbmModule,
    forwardRef(() => RoleModule),
    NotificationModule,
    ResourceModule,
    SqeimsCoreModule,
    DepartmentModule,
    SharedModule,
    DataMappingModule,
    CommonsModule,
    //SftpModule,
    TypeOrmModule.forFeature([
      InvoiceEntity,
      InvoiceDetailsEntity,
      UtilsService,
      SettingService,
      AuditTrailEntity,
      AuditTrailMasterEntity,
      BuyerEntity,
      StateEntity,
      SupplierEntity,
      ShippingEntity,
      HelperConfigService,
      ResourceEntity,
      CountryEntity,
      DataMappingEntity,
      InvoiceOriginalPayloadEntity,
      SftpProcess,

    ]),
  ],
  providers: [
    InvoiceService,
    InvoiceExcelService,
    InvoicceSubscriber,
    InvoicceDetailsSubscriber,
    PdfInvoiceService,
    FileParserService,
    {
      provide: ICsvToDtoParser,
      useClass: CsvToDtoParser,
    },
    BuyerService,
    SupplierService,
    ShippingService,
    ResourceService,
    CountryService,
    BuyerSubscriber,
    SupplierSubscriber,
    ShippingSubscriber,
    InvoiceTypeValidator,
    ConsolidatedBuyersAddressValidator,
    ConsolidatedBuyersEmailValidator,
    ConsolidatedBuyersNameValidator,
    ConsolidatedBuyersEInvoiceDateValidator,
    BuyerRegNoValidator,
    BuyersDetailsRequiredValidator,
    ConsolidatedBuyersSstRegistrationValidator,
    ConsolidatedBuyersPostCodeValidator,
    ConsolidatedBuyersStateValidator,
    ConsolidatedBuyersCountryValidator,
    ConsolidatedBuyersCityValidator,
    ConsolidatedInvoiceValidator,
    InvoiceDetailsService,
    InvoiceDetailsClassificationValidator,
    DuplicationValidation,
    ConsolidatedBuyersContactNumberValidator,
    ConsolidatedBuyersTinValidator,
    SupplierMsicCodeRequiredValidator,
    SupplierBusinessActivityRequiredValidator,
    BuyerCountryForSelfInvoiceValidator,
    SupplierCountryForSelfInvoiceValidator,
    TaxTypeValidator,
    CompanyValidator,
    IsUniqueConstraint,
    SchedulerService,
    AcceptedInvoiceService,
    DataMappingService,
    IRBMRetryService,
    IRBMValidateService,
    CommonUtility,
    AuditTrailService,
    InvoiceTemplateService,
    ExcelUploadService,
    SendEmailService,
    InvoicePayloadService,
    InvoiceIO,
    InvoiceParser,
    {
      provide: SftpProcessService,
      useFactory: (configService: ConfigService, repository: Repository<SftpProcess>) => {
        const storageProvider = configService.get<string>('STORAGE_PROVIDER');
        if (storageProvider === 'sftp') {
          return new SftpProcessService(repository); // or inject dependencies here
        } else {
          return null; // or throw an error if necessary
        }
      },
      inject: [ConfigService, getRepositoryToken(SftpProcess)],
    },

  ],
  exports: [InvoiceService, FileParserService, PdfInvoiceService, InvoiceIO, InvoiceParser],
  controllers: [InvoiceController],
})
export class InvoiceModule { }
