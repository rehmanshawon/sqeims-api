import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";
import { InvoiceDetailsDto } from "../../dto/invoice-details.dto";
import { CommonUtility } from "../../utils/common.utility";

@ValidatorConstraint({ async: false })
export class LineItemTotalDiscountValidator implements ValidatorConstraintInterface {
  validate(totalDiscountAmount: number, args: ValidationArguments) {
    if (totalDiscountAmount === 0) {
      return true;
    }
    if (totalDiscountAmount < 0) {
      return false;
    }
    let invoiceDetailsDto = args.object as any as InvoiceDetailsDto;
    let calculatedDiscountAmount = 0;
    try {
      // Calculate the total discount from discount details
      invoiceDetailsDto.totalDiscountDetails.forEach(detail => {
        if (detail?.discountAmount && detail?.discountRate) {
          const calc = invoiceDetailsDto.subTotal * detail.discountRate

          if (CommonUtility.roundToDecimals(calc, 4) !==
            CommonUtility.roundToDecimals(detail?.discountAmount, 4)) {
            return false
          }

          calculatedDiscountAmount += detail.discountAmount;
        } else if (detail?.discountAmount) {
          calculatedDiscountAmount += detail.discountAmount;
        } else if (detail.discountRate) {
          calculatedDiscountAmount += (invoiceDetailsDto.subTotal * detail.discountRate);
        }
      });
      console.log('TotalLineDiscount :: ', invoiceDetailsDto.totalDiscountAmount, calculatedDiscountAmount);

    } catch (error) {
      return false; // If there's an error parsing JSON or other issues
    }

    // Check if the calculated discount amount matches the provided total discount amount
    return (CommonUtility.roundToDecimals(calculatedDiscountAmount, 4) ===
      CommonUtility.roundToDecimals(totalDiscountAmount, 4));
  }

  defaultMessage(args: ValidationArguments) {
    return `The total discount amount and discount details are not aligned with the provided line total.`;
  }
}

export function IsLineItemTotalDiscountValid(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'IsLineItemTotalDiscountValid',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: LineItemTotalDiscountValidator,
    });
  };
}
