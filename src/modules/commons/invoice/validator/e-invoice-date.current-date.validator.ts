import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator";
import { IinvoiceDto } from "../dto/base/Iinvoice.dto";
import dayjs from "dayjs";
import timezone from "dayjs/plugin/timezone";

dayjs.extend(timezone);

@ValidatorConstraint({ name: "isConsolidatedEInvoiceDateValid", async: false })
export class EInvoiceDateCurrentDateValidator
  implements ValidatorConstraintInterface {
  async validate(value: string, args: ValidationArguments) {
    const invoiceDto = args.object as IinvoiceDto;
    if (!invoiceDto.eInvoiceDate || !invoiceDto.eInvoiceTime) {
      return false;
    }

    // Combine the date and time into a single datetime object in MYT
    const eInvoiceDate = dayjs(`${invoiceDto.eInvoiceDate} ${invoiceDto.eInvoiceTime}`)
      .tz("Asia/Kuala_Lumpur", true) // Converts to MYT (UTC+8)
      .toDate();

    // Get current date in MYT (UTC+8)
    const currentDate = dayjs().tz("Asia/Kuala_Lumpur", true).toDate();

    // Allow up to 8 hours ahead of MYT
    const futureDateAllowance = dayjs(currentDate).add(8, "hour").toDate();

    return eInvoiceDate.getTime() <= futureDateAllowance.getTime();
  }

  defaultMessage(args: ValidationArguments) {
    return "The e-invoice date and time cannot be in the future (UTC+8).";
  }
}

export function IsEInvoiceDateCurrentDate(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isEInvoiceDateCurrentDate",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: EInvoiceDateCurrentDateValidator,
    });
  };
}
