import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { UtilsProvider } from "src/common/providers/utils.provider";
import ClassificationEntity from "src/modules/commons/sqeims-core/entities/classification.entity";
import CountryEntity from "src/modules/commons/sqeims-core/entities/country.entity";
import CurrencyEntity from "src/modules/commons/sqeims-core/entities/currency.entity";
import FreqOfBillTypeEntity from "src/modules/commons/sqeims-core/entities/freqOfBill.entity";
import InvoiceTypeEntity from "src/modules/commons/sqeims-core/entities/invoiceType.entity";
import MSICCodeEntity from "src/modules/commons/sqeims-core/entities/msicCode.entity";
import PaymentMethodEntity from "src/modules/commons/sqeims-core/entities/paymentMethod.entity";
import { ClassificationRepository } from "src/modules/commons/sqeims-core/repositories/classification.repository.service";
import { Repository } from "typeorm";
import DepartmentEntity from "../../department/entities/department.entity";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";

@Injectable()
export class MasterDataService {
  constructor(
    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,
    @InjectRepository(PaymentMethodEntity)
    private readonly paymentMethodRepository: Repository<PaymentMethodEntity>,
    @InjectRepository(InvoiceTypeEntity)
    private readonly invoiceTypeRepository: Repository<InvoiceTypeEntity>,
    @InjectRepository(CurrencyEntity)
    private readonly currencyRepository: Repository<CurrencyEntity>,
    @InjectRepository(MSICCodeEntity)
    private readonly msicCodeRepository: Repository<MSICCodeEntity>,
    @InjectRepository(FreqOfBillTypeEntity)
    private readonly freOfBillTypeRepository: Repository<FreqOfBillTypeEntity>,
    @InjectRepository(CountryEntity)
    private readonly countryRepository: Repository<CountryEntity>,
    private readonly classificationRepository: ClassificationRepository,
    private readonly config: ConfigService,
  ) { }

  async getDepartmentBySource(companyCode: string): Promise<DepartmentEntity> {
    return await this.departmentRepository.findOneBy({
      companyCode,
    });
  }

  async getPaymentModeByCode(paymentMode: string): Promise<PaymentMethodEntity> {
    return await this.paymentMethodRepository.findOneBy({
      paymentMethodCode: paymentMode
    });
  }

  async getPaymentModeByDescription(paymentDescription: string): Promise<PaymentMethodEntity> {
    return await this.paymentMethodRepository.findOneBy({
      paymentMethodDescription: UtilsProvider.capitalizeFirstLetter(
        paymentDescription
      ),
    });
  }

  async getInvoiceTypeByCode(code: string): Promise<InvoiceTypeEntity> {
    return await this.invoiceTypeRepository.findOneBy({
      invoiceTypeCode: code
    });
  }

  async getCurrencyByCode(code: string): Promise<CurrencyEntity> {
    return await this.currencyRepository.findOneBy({
      currencyCode: code?.toUpperCase()
    });
  }

  async getMsicCodeByCode(code: string): Promise<MSICCodeEntity> {
    return await this.msicCodeRepository.findOneBy({
      msicCode: code
    });
  }

  async getFreqOfBillTypeByCode(paymentMode: string): Promise<FreqOfBillTypeEntity> {
    return await this.freOfBillTypeRepository.findOneBy({
      freqOfBillTypeCode: paymentMode
    });
  }

  async getFreqOfBillTypeByDescription(paymentDescription: string): Promise<FreqOfBillTypeEntity> {
    return await this.freOfBillTypeRepository.findOneBy({
      freqOfBillTypeDescription: UtilsProvider.capitalizeFirstLetter(
        paymentDescription
      ),
    });
  }

  async getCountryByCode(code: string): Promise<CountryEntity> {
    return await this.countryRepository.findOneBy({
      countryCode: code
    });
  }

  async getClassificationEntity(classificationText: string): Promise<ClassificationEntity> {
    const isOnlyDigits = /^\d+$/.test(classificationText);
    let classification: ClassificationEntity;

    if (isOnlyDigits) {
      classification = await this.getClassificationByCode(classificationText);
    }
    else {
      classification = await this.getClassificationByFullDesc(classificationText);

      if (!classification) {
        classification = await this.getClassificationByPartialDesc(classificationText);
      }
    }

    return classification;
  }

  async getClassificationEntities(invoiceDetails: InvoiceDetailsDto[]) {
    const classifications: ClassificationEntity[] = []

    for (const detail of invoiceDetails) {
      const classificationText = detail.classification
      const isOnlyDigits = /^\d+$/.test(classificationText);
      let classification: ClassificationEntity;

      if (isOnlyDigits) {
        classification = await this.getClassificationByCode(classificationText);
      }
      else {
        classification = await this.getClassificationByFullDesc(classificationText);

        if (!classification) {
          classification = await this.getClassificationByPartialDesc(classificationText);
        }
      }
      classifications.push(classification)
    }

    return classifications
  }

  private async getClassificationByCode(code: string): Promise<ClassificationEntity> {
    const allRows = await this.classificationRepository.findAll();

    const classificationEntity = allRows.find(classification => classification.classificationCode == code);
    return classificationEntity;
  }

  private async getClassificationByFullDesc(fullDesc: string): Promise<ClassificationEntity> {
    const allRows = await this.classificationRepository.findAll();

    const classificationEntity = allRows.find(classification => classification.classificationDescription.trim().toLowerCase() == fullDesc?.toLowerCase());

    return classificationEntity;
  }

  private async getClassificationByPartialDesc(partialDesc: string): Promise<ClassificationEntity> {
    const allRows = await this.classificationRepository.findAll();

    const classificationEntity = allRows.find((classification, index) => {
      let extraAllowedTexts: string[] = null;

      if (classification.extraAllowedTexts && classification.extraAllowedTexts.trim().length > 0) {
        extraAllowedTexts = JSON.parse(classification.extraAllowedTexts);
      }

      if (!extraAllowedTexts) return false;

      return extraAllowedTexts.some(text => text.trim().toLowerCase() === partialDesc?.toLowerCase())
    });
    return classificationEntity;
  }
}