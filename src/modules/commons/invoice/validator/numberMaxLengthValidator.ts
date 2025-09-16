import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
} from "class-validator";

/**
 * A custom validation constraint to ensure that the string representation of a number
 * does not exceed a specified maximum length.
 *
 * This constraint is suitable for validating numeric values based on their string representation.
 * It converts the provided number value to a string and checks if its length is within the specified maximum.
 *
 * @remarks
 * This constraint uses the `ValidatorConstraintInterface` to define custom validation logic.
 *
 * @example
 * Usage in DTO class
 * @Validate(NumberMaxLength, [18], { message: "The quantity should have a maximum of 31 characters" })
 * quantity: number;
 *
 * @public
 */
@ValidatorConstraint({ name: "NumberMaxLength", async: false })
export class NumberMaxLength implements ValidatorConstraintInterface {
  /**
   * Validates the numeric value based on the specified maximum length.
   *
   * @param value - The numeric value to validate.
   * @param args - The validation arguments containing the maximum length constraint.
   * @returns A boolean indicating whether the validation succeeded.
   */
  validate(value: number, args: ValidationArguments) {
    if (!value && value !== 0) {
      return false;
    }
    // Get the maximum length directly from the constraint parameter
    const maxLength = args.constraints[0];
    if( !value )
      return true;
    // Convert the number to a string and check its length
    const stringValue = value.toLocaleString("fullwide", {
      useGrouping: false,
    });

    return stringValue.length <= maxLength;
  }

  /**
   * Generates a default error message for the validation constraint.
   *
   * @param args - The validation arguments containing the maximum length constraint.
   * @returns A default error message string.
   */
  defaultMessage(args: ValidationArguments) {
    return `The quantity should have a maximum of ${args.constraints} characters`;
  }
}
