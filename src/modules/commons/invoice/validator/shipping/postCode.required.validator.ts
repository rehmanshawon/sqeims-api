import {
  ValidationArguments,
  ValidationOptions,
  ValidatorConstraint,
  ValidatorConstraintInterface,
  registerDecorator,
} from "class-validator";
import { ShippingDto } from "../../dto/shipping.dto";

@ValidatorConstraint({ name: "isPostCodeRequired" })
export class PostCodeRequiredValidator implements ValidatorConstraintInterface {
  validate(
    shippingDto?: ShippingDto,
    validationArguments?: ValidationArguments,
  ): boolean | Promise<boolean> {
    if (
      (shippingDto?.city?.toUpperCase() === "MALAYSIA" ||
        shippingDto?.city?.toUpperCase() === "MYS") &&
      !shippingDto?.postCode
    ) {
      return false;
    }

    return true;
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return "Shipping postal code is not in standard format: required";
  }
}

export function IsPostCodeRequired(validationOptions?: ValidationOptions) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isPostCodeRequired",
      target: object.constructor,
      propertyName,
      constraints: [],
      options: validationOptions,
      validator: PostCodeRequiredValidator,
    });
  };
}
