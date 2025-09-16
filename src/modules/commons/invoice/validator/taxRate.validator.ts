import { registerDecorator, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'TaxRateValidator', async: false })
export class TaxRateValidator implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments): boolean {
    if (typeof value !== 'number') {
        return false;
    }

    if (value < 0) {
        return false;
    }

    // Validate if it has max 2 decimal places
    if (value.toString().split('.')[1]?.length > 2) {
        return false;
    }

    if (value.toString().length > 6) {
        return false;
    }

    return true;
  }

  defaultMessage(args: ValidationArguments): string {
    return 'The Tax rate is not in standard format.';
  }
}

export function IsValidTaxRate(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: Object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [validationOptions?.message],
      validator: TaxRateValidator,
    });
  };
}