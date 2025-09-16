import {
    ValidationArguments,
    ValidationOptions,
    ValidatorConstraint,
    ValidatorConstraintInterface,
    registerDecorator,
  } from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceUtility } from "../utils/invoice.utility";
import { CommonUtility } from "../utils/common.utility";

  @ValidatorConstraint({ name: "TotalNetAmountValidator", async: false })
  export class TotalNetAmountValidator implements ValidatorConstraintInterface {
    validate(
      value: any,
      args?: ValidationArguments,
    ): boolean | Promise<boolean> {

      if (!args || !args.object) { return false;}

      const createInvoiceDto = args.object as CreateInvoiceDto;

      const { totalNetAmount: calculated } =
      InvoiceUtility.getInvoiceAmounts(createInvoiceDto as any);
      console.log('totalNetAmount ::', value, calculated);
      return (
        CommonUtility.roundToDecimals(value, 2) ===
        CommonUtility.roundToDecimals(calculated, 2)
      );

    }
  
    defaultMessage(args: ValidationArguments): string {
      return "The total Net amount does not match, please input correct data.";
    }
  }
  
  export function IsTotalNetAmountValid(
    validationOptions?: ValidationOptions,
  ): PropertyDecorator {
    return (object: Object, propertyName: string) => {
      registerDecorator({
        target: object.constructor,
        propertyName: propertyName,
        options: validationOptions,
        constraints: [validationOptions?.message],
        validator: TotalNetAmountValidator,
      });
    };
  }
  