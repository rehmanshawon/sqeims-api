import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";

@ValidatorConstraint({ name: "isSelfBilledInvoiceTypeValid", async: false })
export class SelfBilledInvoiceTypeValidator
  implements ValidatorConstraintInterface
{
  validate(value: string, validationArguments?: ValidationArguments): boolean {
    if (value == "11" || value === "Self-billed Invoice") {
      return true;
    }
    return false;
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return "The e-Invoice type is not in standard format.";
  }
}

export function IsSelfBilledInvoiceTypeValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isSelfBilledInvoiceTypeValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: SelfBilledInvoiceTypeValidator,
    });
  };
}
