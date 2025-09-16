import { InvoiceDetailsDto } from "./../dto/invoice-details.dto";
import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
    ValidationOptions,
    registerDecorator,
} from 'class-validator';
import { BuyerDto } from "../dto/buyer.dto";
import { PartyIdentificationType } from "src/common/constants/party-type";
import { ClassificationService } from "src/modules/commons/sqeims-core/services/classification.service";
import { CommonUtility } from "../utils/common.utility";

@ValidatorConstraint({ name: 'BuyerRegNoValidator', async: false })
export class BuyerRegNoValidator implements ValidatorConstraintInterface {
    private isConsolidated: boolean = false;
    private buyerType: any;

    constructor(
        private readonly classificationService: ClassificationService
    ) {
    }

    async validate(buyerDto: BuyerDto, args: ValidationArguments) {
        const invoiceDetails = (args.object as any)['invoiceDetails'] as InvoiceDetailsDto[];
        const checkAllClassification = invoiceDetails.every((invField) => invField?.classification === '004');
        if (invoiceDetails?.length > 0 && checkAllClassification) {
            const classificationInput = invoiceDetails[0].classification;
            this.buyerType = (args.object as any)['buyerDetails']['type'];

            const classification = await this.classificationService.getClassificationEntity(classificationInput);
            this.isConsolidated = CommonUtility.isConsolidatedInvoice(classification);

            if (this.isConsolidated) {
                if (!buyerDto?.registrationNo || buyerDto?.registrationNo && buyerDto.registrationNo === "NA")
                    return true;
                if (!buyerDto?.mykadIdNo || buyerDto?.mykadIdNo && buyerDto.mykadIdNo === "NA")
                    return true;
                if (!buyerDto?.passportNumber || buyerDto?.passportNumber && buyerDto.passportNumber === "NA")
                    return true;
            }
            else {
                if (this.buyerType == PartyIdentificationType.BUSINESS && !buyerDto.registrationNo)
                    return false;
                if (this.buyerType == PartyIdentificationType.MALAY_INDIVIDUAL && !buyerDto.mykadIdNo)
                    return false;
                if (this.buyerType == PartyIdentificationType.NON_MALAY_INDIVIDUAL && !buyerDto.passportNumber)
                    return false;
            }
        }

        return true; // Validation passed for other conditions.
    }
    defaultMessage(args: ValidationArguments) {
        const buyerDto = args.value as BuyerDto;

        if (this.isConsolidated) {
            if ((buyerDto.registrationNo && buyerDto.registrationNo !== "NA") ||
                (buyerDto.mykadIdNo && buyerDto.mykadIdNo !== "NA") ||
                (buyerDto.passportNumber && buyerDto.passportNumber !== "NA")) {
                return "The Buyer's Registration/Identification Number/Passport Number is not aligned with consolidation e-invoice : should be empty/NA";
            }
        }
        else {
            if (this.buyerType == PartyIdentificationType.BUSINESS && !buyerDto.registrationNo)
                return "The Buyer`s Registration number is not in standard format:required";
            if (this.buyerType == PartyIdentificationType.MALAY_INDIVIDUAL && !buyerDto.mykadIdNo)
                return "The Buyer`s Mykad Identification number is not in standard format:required";
            if (this.buyerType == PartyIdentificationType.NON_MALAY_INDIVIDUAL && !buyerDto.passportNumber)
                return "The Buyer`s Passport number is not in standard format:required";
            return '';
        }
        return '';
    }
}

export function IsBuyerRegNoValid(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: BuyerRegNoValidator,
        });
    };
}
