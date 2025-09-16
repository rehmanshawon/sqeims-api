import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";
import { InvoiceDetailsUtility } from "../../utils/invoice-details.utility";
import { CommonUtility } from "../../utils/common.utility";

@ValidatorConstraint({ name: "LineSubTotalValidator", async: false })
export class LineSubTotalValidator implements ValidatorConstraintInterface {
  
  validate(value: any, validationArguments?: ValidationArguments): boolean | Promise<boolean> {

    const { object: invDetail } = validationArguments;
    const { calculatedLineTotal: calculated } = InvoiceDetailsUtility.getLineAmounts(invDetail as any);

    return (
      CommonUtility.roundToDecimals(value, 2) ===
      CommonUtility.roundToDecimals(calculated, 2)
    );
  }

  defaultMessage(args: ValidationArguments): string {
    return "The Line Sub Total does not match with unit price multiplied by quantity.";
  }
}

export function IsLineSubTotalValid(validationOptions?: ValidationOptions): PropertyDecorator {

  return (object: Object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [validationOptions?.message],
      validator: LineSubTotalValidator,
    });
  };
}
