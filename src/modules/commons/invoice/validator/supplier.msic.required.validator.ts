import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator";
import { CommonUtility } from "../utils/common.utility";
import { ClassificationService } from "src/modules/commons/sqeims-core/services/classification.service";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import { SupplierDto } from "../dto/supplier.dto";

@ValidatorConstraint({ name: "isSupplierMsicCodeRequired", async: false })
export class SupplierMsicCodeRequiredValidator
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
      if (!this.isSelfInvoice && !supplierDto?.msicCode) {
        // only optional for self invoice
        return false;
      }
    }
    return true; // Validation passed for other classification codes
  }
  defaultMessage(args: ValidationArguments) {
    return "The Supplier MSIC code is not in standard format: required";
  }
}

export function IsSupplierMsicCodeRequired(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isSupplierMsicCodeRequired",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: SupplierMsicCodeRequiredValidator,
    });
  };
}
