import {
  registerDecorator,
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";
import { InvoiceDetailsDto } from "../../dto/invoice-details.dto";
import { CommonUtility } from "../../utils/common.utility";

@ValidatorConstraint({ name: "LineTaxAmountValidator", async: false })
export class LineTaxAmountValidator implements ValidatorConstraintInterface {
  validate(value: number, args: ValidationArguments) {
    let invoiceDetailsDto = args.object as any as InvoiceDetailsDto;
    let calculatedTaxAmount = 0;
    try {
      invoiceDetailsDto.taxAmountDetails.forEach(details => {
        if(details.taxType !== 'E'){
          calculatedTaxAmount += details.amount;
        } else {
          calculatedTaxAmount -= details.amount;
        }
      });
    } catch {
      return false;
    }
    console.log('LineTaxAmount ::', value, calculatedTaxAmount)

    return (
      CommonUtility.roundToDecimals(value, 2) ===
      CommonUtility.roundToDecimals(calculatedTaxAmount, 2)
    );
  }

  defaultMessage(args: ValidationArguments) {
    return "The Line Tax Amount is not standard";
  }
}

export function IsValidLineTaxAmount(validationOptions?: ValidationOptions) {
  return function (object: object, propertyName: string) {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [],
      validator: LineTaxAmountValidator,
    });
  };
}
