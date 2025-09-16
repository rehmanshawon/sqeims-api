import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from "class-validator";
import { InvoiceDetailsDto } from "../../dto/invoice-details.dto";
import { CommonUtility } from "../../utils/common.utility";

interface ILineItem {
  lineTotal: number;
  discountRate: number;
}

@ValidatorConstraint({ async: false })
export class LineChargeValidator implements ValidatorConstraintInterface {
  validate(discountAmount: number, args: ValidationArguments) {
    let invoiceDetailsDto = args.object as any as InvoiceDetailsDto;
    let calculatedCharge = 0;
    try {
      invoiceDetailsDto.feeChargeDetails.forEach(charge => {
        calculatedCharge += charge.amount;
      });
    } catch {
      return false;
    }
    console.log('TotalLineCharge :: ', invoiceDetailsDto.totalFeeChargeAmount,calculatedCharge)

    return (
      CommonUtility.roundToDecimals(invoiceDetailsDto.totalFeeChargeAmount, 2) ===
      CommonUtility.roundToDecimals(calculatedCharge, 2)
    );
  }

  defaultMessage(args: ValidationArguments) {
    return `The discount rate and discount amount are not aligned with the provided line total.`;
  }
}
