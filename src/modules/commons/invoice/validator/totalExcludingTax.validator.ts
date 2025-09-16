import {
  registerDecorator,
  ValidationOptions,
  ValidationArguments,
} from "class-validator";
import { IinvoiceDto } from "../dto/base/Iinvoice.dto";
import { InvoiceDetailsUtility } from "../utils/invoice-details.utility";
import { CommonUtility } from "../utils/common.utility";

export function IsMatchingTotalExcludingTax(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isMatchingTotalExcludingTax",
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (!args || !args.object) {
            return false;
          }

          const { invoiceDetails: lineItems } = args.object as IinvoiceDto;

          const discountInLineItems =
            (
              (args.object as any)?.invoiceDetails?.filter((el) => {
                return (
                  el?.discountAmount === Number(el?.discountAmount) ||
                  el?.discountRate === Number(el?.discountRate)
                );
              }) || []
            ).length > 0;

          let totalExcludingTax: number;

          if (discountInLineItems) {
            totalExcludingTax = lineItems.reduce(
              (accumulator, currentValue) => {
                return (
                  accumulator +
                  InvoiceDetailsUtility.getLineAmounts(currentValue as any)
                    .lineTotalExcludingTax
                );
              },
              0,
            );
          } else {
            const invoice = args.object as any;
            if (invoice?.discountRate) {
              totalExcludingTax =
                invoice?.subtotal - invoice?.subtotal * invoice?.discountRate;
            } else {
              totalExcludingTax = invoice?.subTotal - invoice?.discountAmount;
            }
          }

          return (
            CommonUtility.roundToDecimals(value, 2) ===
            CommonUtility.roundToDecimals(totalExcludingTax, 2)
          );
        },
        defaultMessage: () =>
          "The total excluding tax does not match the sum of line item(s) excluding tax.",
      },
    });
  };
}
