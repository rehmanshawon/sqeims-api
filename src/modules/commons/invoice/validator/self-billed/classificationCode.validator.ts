import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";
import { InvoiceDetailsDto } from "../../dto/invoice-details.dto";

@ValidatorConstraint({
  name: "isSelfBilledClassificationCodeValid",
  async: false,
})
export class SelfBilledClassificationCodeValidator
  implements ValidatorConstraintInterface
{
  private readonly selfBillingClassificationCodes: string[] = [
    "009",
    "032",
    "033",
    "034",
    "035",
    "036",
    "037",
  ];

  validate(value: string, validationArguments?: ValidationArguments): boolean {
    const { property } = validationArguments;

    if (property === "classification") {
      return this.selfBillingClassificationCodes.includes(value);
    }

    const lineItems: InvoiceDetailsDto[] = validationArguments.value;

    if (!lineItems || !Array.isArray(lineItems)) {
      return false; // If value or invoiceDetails is missing or not an array, validation fails
    }

    // Iterate over each InvoiceDetailsDto in the array
    for (const invoiceDetails of lineItems) {
      // Check if classification code is valid for self-billing
      if (
        !this.selfBillingClassificationCodes.includes(
          invoiceDetails.classification,
        )
      ) {
        return false; // If any classification code is invalid, validation fails
      }
    }

    return true; // All classification codes are valid
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return "The classification code does not align with e-Invoice type: Self-Billed";
  }
}

export function IsSelfBilledClassificationCodeValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isSelfBilledClassificationCodeValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: SelfBilledClassificationCodeValidator,
    });
  };
}
