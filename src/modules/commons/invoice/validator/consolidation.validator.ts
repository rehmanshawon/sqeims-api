import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
    ValidationOptions,
    registerDecorator,
} from "class-validator";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";

@ValidatorConstraint({
    name: "isConsolidatedClassificationsValid",
    async: false,
})
export class ConsolidatedInvoiceValidator
    implements ValidatorConstraintInterface {

    async validate(value: any, args: ValidationArguments) {
        const invoiceDetails = (args.object as any)[
            "invoiceDetails"
        ] as InvoiceDetailsDto[];
        const checkAnyClassificationConsolidation = invoiceDetails.some((invField) => invField?.classification === '004');
        if (checkAnyClassificationConsolidation) {
            const checkAllClassificationConsolidation = invoiceDetails.every((invField) => invField?.classification === '004');
            if (!checkAllClassificationConsolidation) {
                return false
            }
            return true; // Validation passed for other classification codes
        }
        return true; // Validation passed for other classification codes
    }
    defaultMessage(args: ValidationArguments) {
        return "All line items must be consolidated";
    }
}

export function IsConsolidatedClassificationsValid(
    validationOptions?: ValidationOptions,
) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: "isConsolidatedClassificationsValid",
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: ConsolidatedInvoiceValidator,
        });
    };
}
