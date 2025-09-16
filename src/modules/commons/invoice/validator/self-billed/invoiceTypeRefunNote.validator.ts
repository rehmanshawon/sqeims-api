import {
    ValidationArguments,
    ValidationOptions,
    ValidatorConstraint,
    ValidatorConstraintInterface,
    registerDecorator,
  } from "class-validator";
  
  @ValidatorConstraint({ name: "isSelfBilledInvoiceTypeRefundNoteValid", async: false })
  export class SelfBilledInvoiceTypeRefundNoteValidator
    implements ValidatorConstraintInterface
  {
    validate(value: string, validationArguments?: ValidationArguments): boolean {
      if (value == "14" || value === "Self-billed RN") {
        return true;
      }
      return false;
    }
  
    defaultMessage(validationArguments?: ValidationArguments): string {
      return "The e-Invoice type is not in standard format.";
    }
  }
  
  export function IsSelfBilledInvoiceTypeRefundNoteValid(
    validationOptions?: ValidationOptions,
  ) {
    return function (object: Object, propertyName: string) {
      registerDecorator({
        name: "isSelfBilledInvoiceTypeRefundNoteValid",
        target: object.constructor,
        propertyName: propertyName,
        constraints: [],
        options: validationOptions,
        validator: SelfBilledInvoiceTypeRefundNoteValidator,
      });
    };
  }
  