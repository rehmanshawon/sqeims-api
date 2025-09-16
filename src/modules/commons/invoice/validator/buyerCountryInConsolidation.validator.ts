import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
    ValidationOptions,
    registerDecorator,
} from "class-validator";
import { BuyerDto } from "../dto/buyer.dto";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import { ClassificationService } from "src/modules/commons/sqeims-core/services/classification.service";
import { CommonUtility } from "../utils/common.utility";

@ValidatorConstraint({
    name: "isConsolidatedBuyersCountryValid",
    async: false,
})
export class ConsolidatedBuyersCountryValidator
    implements ValidatorConstraintInterface {
    private isConsolidated: boolean = false;
    constructor(
        private readonly classificationService: ClassificationService
    ) { }
    async validate(buyerDto: BuyerDto, args: ValidationArguments) {
        const invoiceDetails = (args.object as any)[
            "invoiceDetails"
        ] as InvoiceDetailsDto[];
        const checkAllClassification = invoiceDetails.every((invField) => invField?.classification === '004');
        if (invoiceDetails?.length > 0 && checkAllClassification) {
            const classificationInput = invoiceDetails[0].classification;

            const classification =
                await this.classificationService.getClassificationEntity(
                    classificationInput,
                );
            this.isConsolidated =
                CommonUtility.isConsolidatedInvoice(classification);
            if (this.isConsolidated) {
                if (!buyerDto.country || buyerDto?.country && buyerDto.country === "NA") {
                    return true;
                } else {
                    return false;
                }
            } else if (!buyerDto?.country)
                    return false;
        }
        return true; // Validation passed for other classification codes
    }
    defaultMessage(args: ValidationArguments) {
        const buyerDto: BuyerDto = args.value;
        if (this.isConsolidated) {
            if (buyerDto?.country && buyerDto.country !== "NA")
                return "The Buyer's country is not aligned with consolidation e-invoice.";
        } else {
            return "The Buyer's country is not in standard format:required";
        }
    }
}

export function IsConsolidatedBuyersCountryValid(
    validationOptions?: ValidationOptions,
) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: "isConsolidatedBuyersCountryValid",
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: ConsolidatedBuyersCountryValidator,
        });
    };
}
