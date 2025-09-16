import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";
import { InvoiceTypeService } from "src/modules/commons/sqeims-core/services/invoice-type.service";

@ValidatorConstraint({ async: true })
export class InvoiceTypeValidator implements ValidatorConstraintInterface {
  constructor(private invoiceTypeService: InvoiceTypeService) {}

  async validate(value: string, args: ValidationArguments) {
    const invoiceType =
      await this.invoiceTypeService.getInvoiceTypeEntity(value);
    const allowedInvoiceTypeCode = args.constraints[0];

    return invoiceType?.invoiceTypeCode === allowedInvoiceTypeCode;
  }

  defaultMessage(args: ValidationArguments) {
    return "The e-Invoice type is not in standard format.";
  }
}

export function IsValidInvoiceType(allowedInvoiceType: string, validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [allowedInvoiceType],
      validator: InvoiceTypeValidator,
    });
  };
}
