import {
    ValidationArguments,
    ValidationOptions,
    ValidatorConstraint,
    ValidatorConstraintInterface,
    registerDecorator,
  } from "class-validator";
import { InvoiceDetailsUtility } from "../../utils/invoice-details.utility";
import { CommonUtility } from "../../utils/common.utility";
  
  @ValidatorConstraint({ name: "LineTotalExcludingTaxValidator", async: false })
  export class LineTotalExcludingTaxValidator implements ValidatorConstraintInterface {
    validate(
      value: any,
      validationArguments?: ValidationArguments,
    ): boolean | Promise<boolean> {
      
      const { object: invDetail } = validationArguments;

      const { lineTotalExcludingTax: calculated } =
        InvoiceDetailsUtility.getLineAmounts(invDetail as any);
        console.log('LineTotalExcludingTax ::',value,  calculated)

      return (
        CommonUtility.roundToDecimals(value, 2) ===
        CommonUtility.roundToDecimals(calculated, 2)
      );
    }
  
    defaultMessage(args: ValidationArguments): string {
      return "The line total excluding tax does not match properly, please input correct data.";
    }
  }
  
  export function IsLineTotalExcludingTaxValidator(
    validationOptions?: ValidationOptions,
  ): PropertyDecorator {
    return (object: Object, propertyName: string) => {
      registerDecorator({
        target: object.constructor,
        propertyName: propertyName,
        options: validationOptions,
        constraints: [validationOptions?.message],
        validator: LineTotalExcludingTaxValidator,
      });
    };
  }
  