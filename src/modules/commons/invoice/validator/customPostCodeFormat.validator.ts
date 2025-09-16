import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint()
export class CustomPostCodeFormat implements ValidatorConstraintInterface {
  validate(text: string, validationArguments: ValidationArguments) {
    
    const regexp = /^\d*$/;

    
    if(text !== null && text !== undefined && text !== '') {
      return regexp.test(text);
    }
    return true;
  }
}