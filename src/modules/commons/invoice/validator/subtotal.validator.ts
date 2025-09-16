import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceUtility } from "../utils/invoice.utility";
@ValidatorConstraint({ name: "subtotalValidation", async: false })
export class SubtotalValidation implements ValidatorConstraintInterface {
  validate(value: number, args: ValidationArguments) {
    // const invoiceUtility = new InvoiceUtility(args.object as CreateInvoiceDto);
    
    const invSubTotal: number = (args.object as any)["subTotal"];
    // const invCalculatedSubTotal = invoiceUtility.getSubtotal();
    const invCalculatedSubTotal = InvoiceUtility.getSubtotal(args.object as CreateInvoiceDto);
    const splitNum = invSubTotal?.toString().split(".");

    if (invSubTotal <= 0 || invSubTotal !== invCalculatedSubTotal) {
      return false;
    }

    if (!Number.isInteger(invSubTotal) && splitNum && splitNum[1]?.toString().length > 2) {
      return false;
    }

    return true;
  }

  defaultMessage(args: ValidationArguments) {
    // const invoiceUtility = new InvoiceUtility(args.object as CreateInvoiceDto);
    const invSubTotal = Number((args.object as any)["subTotal"]);
    const invCalculatedSubTotal = InvoiceUtility.getSubtotal(args.object as CreateInvoiceDto);
    const splitNum = invSubTotal.toString().split(".");

    if (invSubTotal < 0) {
      return "The subtotal does not follow the standard code, subtotal cannot be a negative number";
    } else if (invSubTotal > 0 && invSubTotal !== invCalculatedSubTotal) {
      return "The subtotal calculation is incorrect";
    } else if (
      !Number.isInteger(invSubTotal) &&
      splitNum[1]?.toString().length > 2
    ) {
      return "The subtotal is not in standard format";
    }

    return "";
  }
}
