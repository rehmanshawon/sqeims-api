import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator";
import { ClassificationService } from "src/modules/commons/sqeims-core/services/classification.service";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import { SupplierDto } from "../dto/supplier.dto";
import { CommonUtility } from "../utils/common.utility";

@ValidatorConstraint({
  name: "isSupplierBusinessActivityRequired",
  async: false,
})
export class SupplierBusinessActivityRequiredValidator
  implements ValidatorConstraintInterface
{
  private isSelfInvoice: boolean = false;
  constructor(
    private readonly classificationService: ClassificationService
  ) {}
  async validate(supplierDto: SupplierDto, args: ValidationArguments) {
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
      if (!this.isSelfInvoice && !supplierDto?.businessActivityDescription) {
        // only optional for self invoice
        return false;
      }
    }
    return true; // Validation passed for other classification codes
  }
  defaultMessage(args: ValidationArguments) {
    return "The supplier's business activity description is not in standard format: required";
  }
}

export function IsSupplierBusinessActivityRequired(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isSupplierBusinessActivityRequired",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: SupplierBusinessActivityRequiredValidator,
    });
  };
}
