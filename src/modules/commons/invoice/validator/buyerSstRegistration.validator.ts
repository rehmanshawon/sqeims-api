import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
    ValidationOptions,
    registerDecorator,
} from 'class-validator';
import {BuyerDto} from "../dto/buyer.dto";
import { ClassificationService } from 'src/modules/commons/sqeims-core/services/classification.service';
import { CommonUtility } from '../utils/common.utility';

@ValidatorConstraint({ name: 'isConsolidatedBuyersSstRegistrationValid', async: false })
export class ConsolidatedBuyersSstRegistrationValidator implements ValidatorConstraintInterface {
    constructor(
        private readonly classificationService: ClassificationService
    ) {
    }
    async validate( buyerDto: BuyerDto, args: ValidationArguments) {
        const invoiceDetails = (args.object as any)['invoiceDetails'];
        const checkAllClassification = invoiceDetails.every((invField: { classification: string; }) => invField?.classification === '004');
        if (invoiceDetails?.length > 0 && checkAllClassification) {
            const classificationInput = invoiceDetails[0].classification;
            const classification = await this.classificationService.getClassificationEntity(classificationInput);
            return !(CommonUtility.isConsolidatedInvoice(classification) && buyerDto.sstRegistrationNumber && buyerDto.sstRegistrationNumber !== "NA");
        }
        return true;
    }
    defaultMessage(args: ValidationArguments) {
        const buyerDto: BuyerDto = args.value;
        if( buyerDto.sstRegistrationNumber && buyerDto.sstRegistrationNumber !== "NA" )
            return "The Buyer's SST Registration Number is not aligned with consolidation e-invoice : SST should empty/NA";
        return '';
    }

}

export function IsConsolidatedBuyersSstRegistrationValid(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            name: 'isConsolidatedBuyersSstRegistrationValid',
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: ConsolidatedBuyersSstRegistrationValidator,
        });
    };
}
