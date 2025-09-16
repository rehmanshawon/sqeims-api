import {
    ValidatorConstraint,
    ValidatorConstraintInterface,
    ValidationArguments,
    ValidationOptions,
    registerDecorator,
} from 'class-validator';
import { InvoiceDetailsDto } from '../dto/invoice-details.dto';
import { ClassificationService } from 'src/modules/commons/sqeims-core/services/classification.service';

@ValidatorConstraint({ name: 'InvoiceDetailsClassificationValidator', async: false })
export class InvoiceDetailsClassificationValidator implements ValidatorConstraintInterface {
    constructor(
        private readonly classificationService: ClassificationService,
    ) {
    }

    // Checks if all line items have same classification or not.
    async validate( invoiceDetailsDto: InvoiceDetailsDto[], args: ValidationArguments) {

        let firstClassificationCode: string = null;
        for(let lineItem of invoiceDetailsDto) {
            const classification = await this.classificationService.getClassificationEntity( lineItem.classification );
            
            if(firstClassificationCode == null) {
                firstClassificationCode = classification.classificationCode;
            }
            else if (classification.classificationCode !== firstClassificationCode) {
                return false;
            }
        }

        return true;
    }

    defaultMessage(args: ValidationArguments) {
        return "The Classification Code is not in standard format. All line items should have same classification.";
    }
}

export function AreAllLineItemsOfSameClassification(validationOptions?: ValidationOptions) {
    return function (object: Object, propertyName: string) {
        registerDecorator({
            target: object.constructor,
            propertyName: propertyName,
            constraints: [],
            options: validationOptions,
            validator: InvoiceDetailsClassificationValidator,
        });
    };
}
