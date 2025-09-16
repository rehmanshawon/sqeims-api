import { ApiProperty } from '@nestjs/swagger';
import { ValidateIf, IsNotEmpty, IsString, IsArray, Validate, ArrayNotEmpty } from 'class-validator';

// Custom validator to check if the field is empty or contains an empty string in an array
import { ValidatorConstraint, ValidatorConstraintInterface, ValidationArguments } from 'class-validator';

@ValidatorConstraint({ name: 'isNotEmptyOrArrayWithStrings', async: false })
export class IsNotEmptyOrArrayWithStrings implements ValidatorConstraintInterface {
  validate(value: any, args: ValidationArguments) {
    if (Array.isArray(value)) {
      return value.length > 0 && value.every(v => typeof v === 'string' && v.trim() !== '');
    } else if (typeof value === 'string') {
      return value.trim() !== '';
    }
    return false;
  }

  defaultMessage(args: ValidationArguments) {
    return 'The original e-invoice reference number is missed or empty';
  }
}

