import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";


@ValidatorConstraint({ name: 'nameValidation', async: false })
export class NameValidation implements ValidatorConstraintInterface {
  validate(value: string | number, args: ValidationArguments) {
    const name = (args.object as any)['name'];
    
    if(typeof name === 'number') return true
    else return (typeof name === 'string' && name.length < 300);
  }
}