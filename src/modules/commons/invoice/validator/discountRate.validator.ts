import { registerDecorator, ValidationOptions, ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'DiscountRateValidator', async: false })
export class DiscountRateValidator implements ValidatorConstraintInterface {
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
    return 'The Discount rate is not in standard format.';
  }
}

export function IsValidDiscountRate(validationOptions?: ValidationOptions): PropertyDecorator {
  return (object: Object, propertyName: string) => {
    registerDecorator({
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      constraints: [validationOptions?.message],
      validator: DiscountRateValidator,
    });
  };
}