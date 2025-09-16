import { Injectable } from "@nestjs/common";
import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from "class-validator";
import { TaxTypeService } from "src/modules/commons/sqeims-core/services/tax-type.service";


@ValidatorConstraint({ name: 'taxTypeValidator', async: true })
@Injectable()
export class TaxTypeValidator implements ValidatorConstraintInterface {
  constructor(
    private readonly taxTypeService: TaxTypeService,
  ) {}
  async validate(taxType: string, args: ValidationArguments) {
    const taxTypeEntity = await this.taxTypeService.getTaxTypeEntity(taxType)
    console.log('taxTypeEntity', taxType, taxTypeEntity?.id, taxTypeEntity?.taxTypeCode, taxTypeEntity?.taxTypeDescription);
    return Boolean(taxTypeEntity);
  }

  defaultMessage(args: ValidationArguments) {
    return `The Tax Type is not aligned with the standard format.`;
  }
}
