import { HttpStatus } from "@nestjs/common";
import {
  IValidationException,
  ValidationCustomError,
} from "./IValidation.exception";

// Exception intentionally thrown from anywhere regarding validation failure
export class CustomValidationException extends IValidationException {
  constructor(
    propertyName: string,
    errorMessage: string | any,
    httpStatus: HttpStatus.NOT_FOUND | HttpStatus.BAD_REQUEST | HttpStatus.CONFLICT,
  ) {
    super({}, httpStatus);
    this.validationErrors = [
      {
        property: propertyName,
        errors: [errorMessage],
      },
    ];
  }
  validationErrors: ValidationCustomError[];
}
