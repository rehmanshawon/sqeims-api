import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";
import { InvoiceDetailsDto } from "../../dto/invoice-details.dto";

@ValidatorConstraint({ name: "LineTaxTypeValidator", async: false })
export class LineTaxTypeValidator implements ValidatorConstraintInterface {

  validate(value: number, args: ValidationArguments) {
    let invoiceDetailsDto = args.object as any as InvoiceDetailsDto;
    let result = true;


    (invoiceDetailsDto.taxAmountDetails || []).forEach(lineTaxDto => {
      if (lineTaxDto.amount && !lineTaxDto.taxType) {
        result = false;
      }

      if (lineTaxDto.taxType === '06') {
        // Check if both tax rate are 0 or 0.0 or 0.00
        if (lineTaxDto.rate == 0 || lineTaxDto.rate == 0.0 || lineTaxDto.rate == 0.00) {
          return false;  // Validation failed, do not submit
        }
      }
    })

    return result;
  }

  defaultMessage(args: ValidationArguments) {
    return "The Line Tax Type is not standard";
  }
}

export function IsValidLineTaxType(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: LineTaxTypeValidator,
    });
  };
}
