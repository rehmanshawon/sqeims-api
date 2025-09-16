import { HttpException } from "@nestjs/common";

export abstract class IValidationException extends HttpException {
    validationErrors: ValidationCustomError[];
}

export abstract class ValidationCustomError {
    property: string;
    errors: string[];
}