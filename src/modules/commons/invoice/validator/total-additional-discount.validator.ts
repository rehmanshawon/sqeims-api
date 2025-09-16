import {
    ValidationArguments,
    ValidationOptions,
    ValidatorConstraint,
    ValidatorConstraintInterface,
    registerDecorator,
  } from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { CommonUtility } from "../utils/common.utility";
  
  @ValidatorConstraint({ async: false })
  export class LineItemTotalDiscountValidator implements ValidatorConstraintInterface {
    validate(totalAdditionalDiscountAmount: number, args: ValidationArguments) {
      let invoiceDto = args.object as any as CreateInvoiceDto;

      let calculatedDiscountAmount = 0;
      try {
          // Calculate the total discount from discount details
          
          (invoiceDto.totalAdditionalDiscountDetails || []).forEach(detail => {
            if (detail.additionalDiscountAmount) {
              calculatedDiscountAmount += (detail.additionalDiscountAmount || 0);
            }
          });

          // console.log('TotalAdditionalDiscountAmount :: ', invoiceDto.totalAdditionalDiscountAmount, calculatedDiscountAmount)
        } catch (error) {
          return false; // If there's an error parsing JSON
        }

        // Check if the calculated discount amount matches the provided total additional discount amount
        return (CommonUtility.roundToDecimals(calculatedDiscountAmount,4) === 
        CommonUtility.roundToDecimals(totalAdditionalDiscountAmount,4));
    }
  
    defaultMessage(args: ValidationArguments) {
      return `The total additional discount details are not aligned with the provided total additional discount.`;
    }
  }

  export function IsTotalAdditionalDiscountValid(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
      registerDecorator({
        name: 'IsTotalAdditionalDiscountValid',
        target: object.constructor,
        propertyName: propertyName,
        options: validationOptions,
        validator: LineItemTotalDiscountValidator,
      });
    };
  }
  