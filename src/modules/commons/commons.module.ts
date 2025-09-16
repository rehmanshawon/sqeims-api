import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { UtilsService } from "../utils/utils.service";
import { UtilsModule } from "../utils/utils.module";
import { RoleModule } from "../role/role.module";
import { InvoiceTypeService } from "./sqeims-core/services/invoice-type.service";
import { SqeimsCoreModule } from "./sqeims-core/sqeims-core.module";
import { ErrorUtils } from "./utils/error-utils";
import { InvoiceDetailsUtility } from "./invoice/utils/invoice-details.utility";
import { AuditTrailService } from "./audit/services/audit.service";
import StateEntity from "./sqeims-core/entities/state.entity";
import { ResourceService } from "../resource/services/resource.service";
import PaymentMethodEntity from "./sqeims-core/entities/paymentMethod.entity";
import InvoiceTypeEntity from "./sqeims-core/entities/invoiceType.entity";
import CurrencyEntity from "./sqeims-core/entities/currency.entity";
import MSICCodeEntity from "./sqeims-core/entities/msicCode.entity";
import FreqOfBillTypeEntity from "./sqeims-core/entities/freqOfBill.entity";
import CountryEntity from "./sqeims-core/entities/country.entity";
import { ClassificationRepository } from "./sqeims-core/repositories/classification.repository.service";
import { ConfigService } from "@nestjs/config";
import ResourceEntity from "../resource/entities/resource.entity";
import ClassificationEntity from "./sqeims-core/entities/classification.entity";
import { InvoiceProcessor } from "./invoice/processors/invoice.processor";
import SettingEntity from "./setting/entities/setting.entity";
import { BuyerService } from "./invoice/services/buyer.service";
import { InvoiceDetailsService } from "./invoice/services/invoice-details.service";
import { MasterDataService } from "./invoice/services/master-data.service";
import { ShippingService } from "./invoice/services/shipping.service";
import { SupplierService } from "./invoice/services/supplier.service";
import { InvoiceService } from "./invoice/services/invoice.service";
import { CommonUtility } from "./invoice/utils/common.utility";
import { ConsolidatedBuyersAddressValidator } from "./invoice/validator/buyer.address.consolidated.validator";
import { ConsolidatedBuyersContactNumberValidator } from "./invoice/validator/buyerContactNumberInConsolidation.validator";
import { BuyersDetailsRequiredValidator } from "./invoice/validator/buyerDetails.required.validator";
import { ConsolidatedBuyersEmailValidator } from "./invoice/validator/buyerEmail.consolidated.validator";
import { ConsolidatedBuyersNameValidator } from "./invoice/validator/buyerName.consolidated.validator";
import { BuyerRegNoValidator } from "./invoice/validator/buyerRegistrationNo.validator";
import { ConsolidatedBuyersSstRegistrationValidator } from "./invoice/validator/buyerSstRegistration.validator";
import { ConsolidatedBuyersTinValidator } from "./invoice/validator/buyerTinInConsolidation.validator";
import { CompanyValidator } from "./invoice/validator/company.validator";
import { DuplicationValidation } from "./invoice/validator/duplication.validator";
import { ConsolidatedBuyersEInvoiceDateValidator } from "./invoice/validator/eInvoiceDate.consolidated.validator";
import { InvoiceDetailsClassificationValidator } from "./invoice/validator/invoiceDetails.classification.validator";
import { InvoiceTypeValidator } from "./invoice/validator/invoiceType.validator";
import { IsUniqueConstraint } from "./invoice/validator/is-unique.validator";
import { BuyerCountryForSelfInvoiceValidator } from "./invoice/validator/selfInvoice.buyerCountry.validator";
import { SupplierCountryForSelfInvoiceValidator } from "./invoice/validator/selfInvoice.supplierCountry.validator";
import { SupplierBusinessActivityRequiredValidator } from "./invoice/validator/supplier.bussinessActivity.required.validator";
import { SupplierMsicCodeRequiredValidator } from "./invoice/validator/supplier.msic.required.validator";
import { TaxTypeValidator } from "./invoice/validator/tax-type.validator";
import InvoiceEntity from "./invoice/entities/invoice.entity";
import AuditTrailEntity from "./audit/entities/auditDetails.entity";
import AuditTrailMasterEntity from "./audit/entities/auditMaster.entity";
import BuyerEntity from "./invoice/entities/buyer.entity";
import ShippingEntity from "./invoice/entities/shipping.entity";
import SupplierEntity from "./invoice/entities/supplier.entity";
import DepartmentEntity from "./department/entities/department.entity";
import { SettingModule } from "./setting/setting.module";
import { IrbmModule } from "./irbm/irbm.module";
import { DepartmentModule } from "./department/department.module";
import { AuditTrailMasterSubscriber } from "./audit/subscribers/audit-master.subscriber";
import { AuditTrailSubscriber } from "./audit/subscribers/audit.subscriber";
import { TaxTypeService } from "./sqeims-core/services/tax-type.service";
import { TaxTypeRepository } from "./sqeims-core/repositories/tax-type.repository.service";
import TaxTypeEntity from "./sqeims-core/entities/taxType.entity";
import { PermissionService } from "../role/services/permission.service";
import { BusinessAppActivityModule } from './business-app-activity/business-app-activity.module';
import PermissionEntity from "../role/entities/permission.entity";
import { DataMappingService } from "../data_mapping/services/data_mapping.service";
import DataMappingEntity from "../data_mapping/entities/data-mapping.entity";
import { LockService } from "./invoice/schedulers/lock.service";
import InvoiceDetailsEntity from "./invoice/entities/invoice-details.entity";
import { BullModule } from "@nestjs/bull";
import { QUEUE_EMAIL, QUEUE_INVOICE_ACCEPTED, QUEUE_INVOICE_CREATE, QUEUE_IRBM_RETRY, QUEUE_IRBM_VALIDATE } from "./invoice/constants/scheduler.constants";
import { CreateInvoiceProcessor } from "./invoice/processors/create-invoice.processor";
import InvoiceExtraFiledsEntity from "./invoice/entities/invoice-extra-field.entity";
import { ExtraFieldsService } from "./invoice/services/invoice-extra-fields.service";
import { DuplicationOfPrepaymentReferenceNumber } from "./invoice/validator/prepayment-reference-number.duplicate";
import { IRBMValidateProcessor } from "./invoice/processors/irbm-validate.processor";
import { IRBMRetryProcessor } from "./invoice/processors/irbm-retry.processor";
import { InvoiceAcceptedProcessor } from "./invoice/processors/accept-invoice.processor";
import { EmailProcessor } from "./invoice/processors/email.processor";
import InvoiceOriginalPayloadEntity from "./invoice/entities/invoice-original-payload.entity";
import { BlobServiceClient } from "@azure/storage-blob";
import { AzureStorageModule } from "../azure_blob/azure-storage.module";
import { FileParserService } from "./invoice/services/file-parser.service";
import { TaxSummaryModule } from './tax-summary/tax-summary.module';
import { InvoiceDetailsSeedService } from "./invoice/services/invoice-details-seed";

@Module({
  imports: [
    UtilsModule,
    TypeOrmModule.forFeature([
      InvoiceEntity,
      InvoiceDetailsEntity,
      AuditTrailEntity,
      DepartmentEntity,
      AuditTrailMasterEntity,
      InvoiceTypeService,
      UtilsService,
      BuyerEntity,
      ShippingEntity,
      SupplierEntity,
      StateEntity,
      PaymentMethodEntity,
      InvoiceTypeEntity,
      CurrencyEntity,
      MSICCodeEntity,
      FreqOfBillTypeEntity,
      CountryEntity,
      ResourceEntity,
      ClassificationEntity,
      SettingEntity,
      TaxTypeEntity,
      PermissionEntity,
      DataMappingEntity,
      InvoiceExtraFiledsEntity,
      InvoiceOriginalPayloadEntity
    ]),
    SqeimsCoreModule,
    RoleModule,
    SettingModule,
    IrbmModule,
    DepartmentModule,
    BusinessAppActivityModule,
    TaxSummaryModule,
    BullModule.registerQueue({
      name: QUEUE_INVOICE_CREATE,
    }),
    BullModule.registerQueue({
      name: QUEUE_IRBM_RETRY,
    }),
    BullModule.registerQueue({
      name: QUEUE_IRBM_VALIDATE,
    }),
    BullModule.registerQueue({
      name: QUEUE_INVOICE_ACCEPTED,
    }),
    BullModule.registerQueue({
      name: QUEUE_EMAIL,
    }),

  ],
  providers: [
    BuyerService,
    ShippingService,
    SupplierService,
    InvoiceDetailsService,
    MasterDataService,
    InvoiceDetailsUtility,
    AuditTrailService,
    AuditTrailSubscriber,
    AuditTrailMasterSubscriber,
    ResourceService,
    ConfigService,
    ClassificationRepository,
    InvoiceProcessor,
    InvoiceService,
    TaxTypeService,
    TaxTypeRepository,
    PermissionService,
    CommonUtility,
    ErrorUtils,
    InvoiceTypeValidator,
    ConsolidatedBuyersAddressValidator,
    ConsolidatedBuyersEmailValidator,
    ConsolidatedBuyersNameValidator,
    ConsolidatedBuyersEInvoiceDateValidator,
    BuyerRegNoValidator,
    BuyersDetailsRequiredValidator,
    ConsolidatedBuyersSstRegistrationValidator,
    InvoiceDetailsClassificationValidator,
    DuplicationValidation,
    DuplicationOfPrepaymentReferenceNumber,
    ConsolidatedBuyersContactNumberValidator,
    ConsolidatedBuyersTinValidator,
    SupplierMsicCodeRequiredValidator,
    SupplierBusinessActivityRequiredValidator,
    BuyerCountryForSelfInvoiceValidator,
    SupplierCountryForSelfInvoiceValidator,
    TaxTypeValidator,
    CompanyValidator,
    IsUniqueConstraint,
    LockService,
    CreateInvoiceProcessor,
    DataMappingService,
    ExtraFieldsService,
    IRBMValidateProcessor,
    IRBMRetryProcessor,
    InvoiceAcceptedProcessor,
    EmailProcessor,
    InvoiceOriginalPayloadEntity,
    TaxTypeService,
    InvoiceDetailsSeedService
    // {
  ],
  exports: [InvoiceProcessor, IRBMValidateProcessor, IRBMRetryProcessor, InvoiceAcceptedProcessor, BuyerService, InvoiceDetailsService, MasterDataService, ShippingService, SupplierService, ErrorUtils, InvoiceDetailsUtility, AuditTrailService, InvoiceService, TaxTypeService, PermissionService, LockService, BullModule, DataMappingService, LockService, ExtraFieldsService, IrbmModule, EmailProcessor, InvoiceOriginalPayloadEntity
  ],
})
export class CommonsModule { }