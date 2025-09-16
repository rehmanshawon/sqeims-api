
import { Module } from "@nestjs/common";
import { SqeimsCoreController } from "./controllers/sqeims-core.controller";
import { SqeimsCoreService } from "./services/sqeims-core.service";
import { TypeOrmModule } from "@nestjs/typeorm";
import CountryEntity from "./entities/country.entity";
import CurrencyEntity from "./entities/currency.entity";
// import HSCodeEntity from "./entities/HSCode.entity";
import InvoiceTypeEntity from "./entities/invoiceType.entity";
import TaxTypeEntity from "./entities/taxType.entity";
import MSICCodeEntity from "./entities/msicCode.entity";
import PaymentMethodEntity from "./entities/paymentMethod.entity";
import ClassificationEntity from "./entities/classification.entity";
import MeasurementEntity from "./entities/measurement.entity";
import FreqOfBillTypeEntity from "./entities/freqOfBill.entity";
import StateEntity from "./entities/state.entity";
import { CurrencyController } from "./controllers/currency.controller";
import { CurrencyService } from "./services/currency.service";
import { ClassificationService } from "./services/classification.service";
import { MeasurementService } from "./services/measurement.service";
import { ClassificationRepository } from "./repositories/classification.repository.service";
import { MeasurementRepository } from "./repositories/measurement.repository.service";
import MsicCategoryEntity from "./entities/msicCategory.entity";
import { TaxTypeService } from "./services/tax-type.service";
import { TaxTypeRepository } from "./repositories/tax-type.repository.service";
import { CountryService } from "./services/country.service";
import { InvoiceTypeRepository } from "./repositories/invoice-type.repository.service";
import { InvoiceTypeService } from "./services/invoice-type.service";
import { CurrencyRepository } from "./repositories/currency.repository.service";
import { StateService } from './services/state.service';
import { CountryController } from "./controllers/country.controller";
import { StateController } from "./controllers/state.controller";
import { CityService } from "./services/city.service";
import CityEntity from "./entities/city.entity";
import { CityController } from "./controllers/city.controller";
import { TaxTypeController } from "./controllers/taxType.controller";
import { InvoiceTypeController } from "./controllers/invoicetype.controller";


@Module({
  imports: [
    TypeOrmModule.forFeature([
      CountryEntity,
      CurrencyEntity,
      //HSCodeEntity,
      InvoiceTypeEntity,
      TaxTypeEntity,
      MSICCodeEntity,
      FreqOfBillTypeEntity,
      PaymentMethodEntity,
      ClassificationEntity,
      MeasurementEntity,
      MsicCategoryEntity,
      StateEntity,
      CityEntity,
    ]),
  ],
  controllers: [SqeimsCoreController, CurrencyController, CountryController, StateController, CityController, TaxTypeController, InvoiceTypeController],
  providers: [
    SqeimsCoreService,
    CurrencyService,
    CountryService,
    ClassificationService,
    MeasurementService,
    TaxTypeService,
    InvoiceTypeService,
    StateService,
    CityService,
    ClassificationRepository,
    MeasurementRepository,
    TaxTypeRepository,
    InvoiceTypeRepository,
    CurrencyRepository,
  ],
  exports: [
    TypeOrmModule,
    ClassificationService,
    MeasurementService,
    TaxTypeService,
    CountryService,
    StateService,
    InvoiceTypeService,
    CurrencyService,
  ],
})
export class SqeimsCoreModule { }
