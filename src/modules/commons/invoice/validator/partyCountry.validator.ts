import { ValidationArguments, ValidatorConstraint, ValidatorConstraintInterface } from "class-validator";


@ValidatorConstraint({ name: 'partyCountryValidation', async: false })
export class PartyCountryValidation implements ValidatorConstraintInterface {
  validate(value: string, args: ValidationArguments) {
    const country = (args.object as any)['country'];

    return !((country?.toUpperCase() === 'MALAYSIA' || country?.toUpperCase() === 'MYS') && !value);
  }
}