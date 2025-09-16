import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";

@ValidatorConstraint({ name: "isSelfBilledInvoiceTypeValid", async: false })
export class SelfBilledDNTypeValidator
  implements ValidatorConstraintInterface
{
  validate(value: string, validationArguments?: ValidationArguments): boolean {
    if (value == "13" || value === "Self-billed Debit Note") {
      return true;
    }
    return false;
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return "The e-Invoice type is not in standard format.";
  }
}

export function IsSelfBilledDNTypeValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isSelfBilledInvoiceTypeValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: SelfBilledDNTypeValidator,
    });
  };
}
