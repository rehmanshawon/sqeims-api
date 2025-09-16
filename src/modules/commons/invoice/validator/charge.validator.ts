import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { CommonUtility } from "../utils/common.utility";

@ValidatorConstraint({ async: false })
export class ChargeValidator implements ValidatorConstraintInterface {
  validate(discountAmount: number, args: ValidationArguments) {
    let invoiceDto = args.object as any as CreateInvoiceDto;
    let calculatedCharge = 0;
    try {
      invoiceDto.feeChargeDetails.forEach(charge => {
        calculatedCharge += charge.amount;
      });
    } catch {
      return false;
    }
    // console.log('TotalCharge ::', invoiceDto.totalFeeChargeAmount,calculatedCharge)

    return (
      CommonUtility.roundToDecimals(invoiceDto.totalFeeChargeAmount, 2) ===
      CommonUtility.roundToDecimals(calculatedCharge, 2)
    );
  }

  defaultMessage(args: ValidationArguments) {
    return `The discount rate and discount amount are not aligned with the provided line total.`;
  }
}
