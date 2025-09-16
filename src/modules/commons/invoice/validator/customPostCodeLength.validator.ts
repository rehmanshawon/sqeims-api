import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from 'class-validator';

@ValidatorConstraint()
export class CustomPostCodeLength implements ValidatorConstraintInterface {
  validate(text: string, args: ValidationArguments) {
    const country = (args.object as any)['country'];
    let minLength = args.constraints[0], maxLength = args.constraints[1];
    if(country?.toUpperCase() === 'MALAYSIA' || country?.toUpperCase() === 'MYS')
    {
        minLength = 5;
        maxLength = 5
    }

    if(text !== null && text !== undefined && text !== '') {
      return (text.length >= minLength && text.length <= maxLength);
    }
    return true;
  }

  defaultMessage(args: ValidationArguments) {
    const country = (args.object as any)['country'];
    let minLength = args.constraints[0], maxLength = args.constraints[1];

    if(country?.toUpperCase() === 'MALAYSIA' || country?.toUpperCase() === 'MYS') {
      return `${args.targetName.replace('Dto', '')} Post Code does not follow the standard code:  should be 5 characters long`;
    }
    else{
        return `${args.targetName.replace('Dto', '')} Post Code does not follow the standard code:  should be min ' + ${minLength} + ' and max ' + ${maxLength} + ' characters long`;
    }
  }
}