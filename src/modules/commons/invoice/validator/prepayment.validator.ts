import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator";
import { CreateInvoiceDto } from "../dto/invoice.dto";

@ValidatorConstraint({
  name: "isPrepaymentValid",
  async: false,
})
export class IsPrepaymentValidator
  implements ValidatorConstraintInterface
{
  async validate(value: any, args: ValidationArguments) {
    const invoice: CreateInvoiceDto = args.object as CreateInvoiceDto;
    if(invoice.prepaymentReferenceNumber && (!invoice.prepaymentDate || !invoice.prepaymentTime || !invoice.prepaymentAmount)){
      return false;
    }
    if(!invoice.prepaymentReferenceNumber && (invoice.prepaymentDate || invoice.prepaymentTime || invoice.prepaymentAmount)){
      return false;
    }
    return true;
  }
  defaultMessage(args: ValidationArguments) {
    return "The prepayment data is not according to the standard.";
  }
}

export function IsPrepaymentValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isPrepaymentValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: IsPrepaymentValidator,
    });
  };
}
