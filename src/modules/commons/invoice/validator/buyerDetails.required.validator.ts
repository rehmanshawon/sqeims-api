import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
} from 'class-validator';
import {BuyerDto} from "../dto/buyer.dto";
import { CommonUtility } from '../utils/common.utility';
import { ClassificationService } from 'src/modules/commons/sqeims-core/services/classification.service';

/*
*
* validate required field based on classification code 004.
* 004 is for Consolidated invoice
*
**/
@ValidatorConstraint({ name: 'isBuyersDetailsRequired', async: false })
export class BuyersDetailsRequiredValidator implements ValidatorConstraintInterface {

    constructor(
        private readonly classificationService: ClassificationService
    ) {
    }
    async validate( buyerDto: BuyerDto, args: ValidationArguments) {
        const invoiceDetails = (args.object as any)['invoiceDetails'];
        if( invoiceDetails?.length > 0 && invoiceDetails[0]?.classification ) {
            const classificationInput = invoiceDetails[0].classification;
            const classification = await this.classificationService.getClassificationEntity( classificationInput );
            if( !CommonUtility.isConsolidatedInvoice( classification ) ){
                if( !buyerDto.country )
                    return false;
                if( !buyerDto.state )
                    return false;
                if( !buyerDto.addressLine1 )
                    return false;
            }
        }

        return true; // Validation passed for other classification codes
    }
    defaultMessage(args: ValidationArguments) {
        const buyerDto: BuyerDto = args.value;
        if( !buyerDto.country )
            return "The Buyer's Address is not in standard format: Country is required";
        if( !buyerDto.state )
            return "The Buyer's Address is not in standard format: State is required";
        if( !buyerDto.addressLine1 )
            return "The Buyer's Address is not in standard format: AddressLine 1 is required";
        return '';
    }

}
