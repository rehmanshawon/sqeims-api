import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceUtility } from "../utils/invoice.utility";
import { CommonUtility } from "../utils/common.utility";

interface ILineItem {
  subtotal: number;
  discountRate: number;
}

@ValidatorConstraint({ async: false })
export class TotalDiscountCalculationValidator implements ValidatorConstraintInterface {
  validate(discountAmount: number, args: ValidationArguments) {
    const invoice = args.object as CreateInvoiceDto;
    const subTotal = InvoiceUtility.getSubtotal(args.object as CreateInvoiceDto);
    const calculatedDiscount = subTotal - invoice.totalExcludingTax;

    if(discountAmount < 0) {
      return false;
    }
    
    if(discountAmount === 0) {
      return true;
    }
  
    if(CommonUtility.roundToDecimals(calculatedDiscount, 4) !==  
    CommonUtility.roundToDecimals(discountAmount, 4)) {
      return false;
    }
  
    return true;
  }

  defaultMessage(args: ValidationArguments) {
    return `Total discount calculation is not standard.`;
  }
}
