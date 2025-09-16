import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";

@ValidatorConstraint({ name: "isSelfBilledCNTypeValid", async: false })
export class SelfBilledCNTypeValidator
  implements ValidatorConstraintInterface
{
  validate(value: string, validationArguments?: ValidationArguments): boolean {
    if (value == "12" || value === "Self-billed Credit Note") {
      return true;
    }
    return false;
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return "The e-Invoice type is not in standard format.";
  }
}

export function IsSelfBilledCNTypeValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isSelfBilledCNTypeValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: SelfBilledCNTypeValidator,
    });
  };
}
