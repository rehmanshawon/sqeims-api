import { ValidationArguments, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface, registerDecorator } from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceUtility } from "../utils/invoice.utility";
import { CommonUtility } from "../utils/common.utility";

@ValidatorConstraint({ name: "TotalPayableAmountValidator", async: false })
export class TotalPayableAmountValidator implements ValidatorConstraintInterface {
  validate(value: number, validationArguments?: ValidationArguments): boolean {
    if (!validationArguments || !validationArguments.object) { return false; }
    const invoice = validationArguments.object as CreateInvoiceDto;

    const calculatedTotalPayableAmount = InvoiceUtility.getTotalPayableAmount(invoice)
    // console.log('TotalPayableAmount ::', value, calculatedTotalPayableAmount);
    return CommonUtility.roundToDecimals(value, 2) === CommonUtility.roundToDecimals(calculatedTotalPayableAmount, 2);
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return "Total Payable Amount is not correct."
  }
}

export function IsTotalPayableAmountValid(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: Object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [validationOptions?.message],
      validator: TotalPayableAmountValidator,
    });
  };
}