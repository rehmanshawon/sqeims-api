import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint()
export class CustomCityFormat implements ValidatorConstraintInterface {
  validate(text: string, validationArguments: ValidationArguments) {
    
    const regexp = new RegExp(/^[a-zA-Z ]+$/);
    
    if(text !== null && text !== undefined && text !== '') {
      return regexp.test(text);
    }
    return true;
  }
}