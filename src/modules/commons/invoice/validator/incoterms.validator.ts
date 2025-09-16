import {
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator";
import { DTORegExp } from "src/common/validators/dtoValidator";

export function IsIncotermValid(validationOptions?: ValidationOptions,) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isCustomString',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (typeof value !== 'string') {
            return false;
          }
          if (value.length > 3) {
            return false;
          }
          const regex = DTORegExp.ONLY_LETTERS.regex;
          if (!regex.test(value)) {
            return false;
          }
          return true;
        },
        defaultMessage(args: ValidationArguments) {
          return 'The Incoterm is not in standard format.';
        },
      },
    });
  };
}
