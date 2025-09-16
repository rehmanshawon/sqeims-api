import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceUtility } from "../utils/invoice.utility";
import { CommonUtility } from "../utils/common.utility";

export function IsMatchingTotalIncludingTax(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isMatchingTotalIncludingTax",
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (!args || !args.object) {
            return false;
          }

          const createInvoiceDto = args.object as CreateInvoiceDto;

          const { totalIncludingTax } =
          InvoiceUtility.getInvoiceAmounts(createInvoiceDto as any);
    
          console.log('TotalIncludingTax ::',value,  totalIncludingTax)
          return (
            CommonUtility.roundToDecimals(value, 2) ===
            CommonUtility.roundToDecimals(totalIncludingTax, 2)
          );
        },
        defaultMessage: () =>
          "The total including tax does not match the sum of line item(s) including tax.",
      },
    });
  };
}
