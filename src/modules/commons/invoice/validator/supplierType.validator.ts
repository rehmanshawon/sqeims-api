import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";
import { PartyIdentificationType } from "src/common/constants/party-type";


@ValidatorConstraint({ name: 'supplierTypeBusinessValidation', async: false })
export class SupplierTypeBusinessValidation implements ValidatorConstraintInterface {
  validate(value: string, args: ValidationArguments) {
    const supplierType = (args.object as any)['supplierType'];
    return !(supplierType === PartyIdentificationType.BUSINESS && !value);
  }

  defaultMessage(args: ValidationArguments) {
    const supplierType = (args.object as any)['supplierType'];

    if (supplierType === PartyIdentificationType.BUSINESS) {
      return 'Supplier registration number is required for Business type';
    }
    return '';
  }
}

@ValidatorConstraint({ name: 'supplierTypeIndividualValidation', async: false })
export class SupplierTypeIndividualValidation implements ValidatorConstraintInterface {

  validate(value: string, args: ValidationArguments) { 

    const supplierType = (args.object as any)['supplierType'];
    return !(supplierType === PartyIdentificationType.MALAY_INDIVIDUAL && !value)
  }

  defaultMessage(args: ValidationArguments) {
    const supplierType = (args.object as any)['supplierType'];

    if (supplierType === PartyIdentificationType.MALAY_INDIVIDUAL) {
      return 'Malaysian Mykad identification number is required for Malaysian Individual type';
    }

    return '';
  }
}

@ValidatorConstraint({ name: 'supplierTypeNonIndividualValidation', async: false })
export class SupplierTypeNonIndividualValidation implements ValidatorConstraintInterface {

  validate(value: string, args: ValidationArguments) { 

    const supplierType = (args.object as any)['supplierType'];

    return !(supplierType === PartyIdentificationType.NON_MALAY_INDIVIDUAL && !value);
  }

  defaultMessage(args: ValidationArguments) {
    
    const supplierType = (args.object as any)['supplierType'];

    if (supplierType === PartyIdentificationType.NON_MALAY_INDIVIDUAL) {
      return 'Passport number is required for Non-Malaysian Individual type';
    }

    return '';
  }
}