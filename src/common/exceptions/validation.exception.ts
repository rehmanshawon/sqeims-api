import { HttpStatus, ValidationError } from "@nestjs/common";
import { IValidationException, ValidationCustomError } from "./IValidation.exception";

// Exception generated in class validatior validation pipe
export class ValidationException extends IValidationException {
  constructor(errors: ValidationError[]) {
    super({},  HttpStatus.BAD_REQUEST);
    this.validationErrors = this.flattenErrors(errors);
  }
  validationErrors: ValidationCustomError[];

  private flattenErrors(errors: ValidationError[]): ValidationCustomError[] {
    const customErrors: ValidationCustomError[] = [];

    errors.forEach((error) => {
      const property = error.property;

      if (error.children && error.children.length > 0) {
        // Flatten and include errors for nested objects
        const nestedErrors = this.flattenErrors(error.children);
        nestedErrors.forEach((nestedError) => {
          nestedError.property = `${property}.${nestedError.property}`;
          customErrors.push(nestedError);
        });
      } else {
        // Include errors for the current level
        const customError: ValidationCustomError = {
          property,
          errors: Object.keys(error.constraints || {}).map(
            (constraint) => error.constraints[constraint],
          ),
        };
        customErrors.push(customError);
      }
    });

    return customErrors;
  }
}
