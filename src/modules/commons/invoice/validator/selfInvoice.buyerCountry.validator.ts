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
  name: "isBuyerCountryForSelfInvoiceValid",
  async: false,
})
export class BuyerCountryForSelfInvoiceValidator
  implements ValidatorConstraintInterface
{
  private isSelfInvoice: boolean = false;
  constructor(
    private readonly classificationService: ClassificationService
  ) {}
  async validate(buyerDto: BuyerDto, args: ValidationArguments) {
    const invoiceDetails = (args.object as any)[
      "invoiceDetails"
    ] as InvoiceDetailsDto[];
    if (invoiceDetails?.length > 0 && invoiceDetails[0]?.classification) {
      const classificationInput = invoiceDetails[0].classification;
      const classification =
        await this.classificationService.getClassificationEntity(
          classificationInput,
        );
      this.isSelfInvoice = CommonUtility.isSelfInvoiceByClassification(
        classification?.classificationCode,
      );
      if (this.isSelfInvoice) {
        // buyer country should be malaysia for self invoice
        if (!buyerDto?.country) return false;
        if (
          buyerDto.country.toLocaleLowerCase() !== "malaysia" &&
          buyerDto.country !== "MYS"
        )
          return false;
      }
    }
    return true; // Validation passed for other classification codes
  }
  defaultMessage(args: ValidationArguments) {
    return "The Buyer`s State/Country is not according to the standard.";
  }
}

export function IsBuyerCountryForSelfInvoiceValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isBuyerCountryForSelfInvoiceValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: BuyerCountryForSelfInvoiceValidator,
    });
  };
}
