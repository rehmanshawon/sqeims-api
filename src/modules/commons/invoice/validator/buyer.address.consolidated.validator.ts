import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
    ValidationOptions,
    registerDecorator,
} from 'class-validator';
import { BuyerDto } from "../dto/buyer.dto";
import { CommonUtility } from '../utils/common.utility';
import { ClassificationService } from 'src/modules/commons/sqeims-core/services/classification.service';

@ValidatorConstraint({ name: 'isConsolidatedBuyersAddressValid', async: false })
export class ConsolidatedBuyersAddressValidator implements ValidatorConstraintInterface {
    constructor(
        private readonly classificationService: ClassificationService
    ) {
    }
    async validate(buyerDto: BuyerDto, args: ValidationArguments) {
        const invoiceDetails = (args.object as any)['invoiceDetails'];
        const checkAllClassification = invoiceDetails.every((invField) => invField?.classification === '004');
        if (invoiceDetails?.length > 0 && checkAllClassification) {
            const classificationInput = invoiceDetails[0]?.classification;
            const classification = await this.classificationService.getClassificationEntity(classificationInput);
            if (CommonUtility.isConsolidatedInvoice(classification)) {

                const fieldsToCheck = ['country', 'state', 'city', 'postCode', 'addressLine1', 'addressLine2', 'addressLine3'];

                if (fieldsToCheck.some((field) => buyerDto[field] && buyerDto[field] !== 'NA')) {
                    return false;
                }
            }
        }

        return true; // Validation passed for other classification codes
    }
    defaultMessage(args: ValidationArguments) {
        const buyerDto: BuyerDto = args.value;
        let fieldList: string[] = [];
        if (buyerDto?.country && buyerDto.country !== "NA")
            fieldList.push("Country");
        if (buyerDto?.state && buyerDto.state !== "NA")
            fieldList.push("State");
        if (buyerDto?.city && buyerDto.city !== "NA")
            fieldList.push("City");
        if (buyerDto?.postCode && buyerDto.postCode !== "NA")
            fieldList.push("Post code");
        if (buyerDto?.addressLine1 && buyerDto.addressLine1 !== "NA")
            fieldList.push("AddressLine1");
        if (buyerDto?.addressLine2 && buyerDto.addressLine2 !== "NA")
            fieldList.push("AddressLine2");
        if (buyerDto?.addressLine3 && buyerDto.addressLine3 !== "NA")
            fieldList.push("AddressLine3");
        if (fieldList.length > 0)
            return "The Buyer's Address is not aligned with consolidation e-invoice : " + fieldList.join(", ") + " should be NA";
        return '';
    }

}

export function IsConsolidatedBuyersAddressValid(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: 'isConsolidatedBuyersAddressValid',
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: ConsolidatedBuyersAddressValidator,
        });
    };
}
