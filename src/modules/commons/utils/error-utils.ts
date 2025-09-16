import { HttpStatus } from "@nestjs/common";
import { CustomValidationException } from "src/common/exceptions/custom-validation.exception";

export class ErrorUtils {

    public static throwNotFoundException( propertyName: string, errorMessage: string,){
        throw new CustomValidationException(
            propertyName,
            errorMessage,
            HttpStatus.NOT_FOUND);
    }

    public static throwBadRequestException( propertyName: string, errorMessage: string,){
        throw new CustomValidationException(
            propertyName,
            errorMessage,
            HttpStatus.BAD_REQUEST);
    }
}