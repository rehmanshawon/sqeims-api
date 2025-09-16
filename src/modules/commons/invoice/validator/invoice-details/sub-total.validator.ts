import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";
import { InvoiceDetailsDto } from "../../dto/invoice-details.dto";
import { CommonUtility } from "../../utils/common.utility";

@ValidatorConstraint({ name: "SubTotalValidator", async: false })
export class SubTotalValidator implements ValidatorConstraintInterface {
  validate(
    value: any,
    validationArguments?: ValidationArguments,
  ): boolean | Promise<boolean> {
    const { object: invDetail } = validationArguments;
    const calculated = CommonUtility.roundToDecimals(
      (invDetail as InvoiceDetailsDto).taxAmount +
        (invDetail as InvoiceDetailsDto).subTotal,
      2,
    );

    return CommonUtility.roundToDecimals(value, 2) === calculated;
  }

  defaultMessage(args: ValidationArguments): string {
    return "The Sub Total is not in standard format.";
  }
}

export function IsSubTotalValid(
  validationOptions?: ValidationOptions,
): PropertyDecorator {
  return (object: Object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [validationOptions?.message],
      validator: SubTotalValidator,
    });
  };
}
