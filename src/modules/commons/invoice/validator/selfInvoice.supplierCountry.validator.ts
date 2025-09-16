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
  
  @ValidatorConstraint({ name: "isSupplierCountryForSelfInvoiceValid", async: false })
  export class SupplierCountryForSelfInvoiceValidator implements ValidatorConstraintInterface
  {
    private isSelfInvoice: boolean = false;
    constructor(
      private readonly classificationService: ClassificationService
    ) {}
    async validate( supplierDto: SupplierDto, args: ValidationArguments) {

      const invoiceDetails = (args.object as any)["invoiceDetails"] as InvoiceDetailsDto[];
      if (invoiceDetails?.length > 0 && invoiceDetails[0]?.classification) {
        const classificationInput = invoiceDetails[0].classification;
        const classification =
          await this.classificationService.getClassificationEntity(
            classificationInput,
          );
        this.isSelfInvoice = CommonUtility.isSelfInvoiceByClassification( classification?.classificationCode );
        if ( this.isSelfInvoice) { // supplier country should be out side of malaysia for self invoice
            if( !supplierDto?.country )
            return false;
        if( supplierDto.country.toLocaleLowerCase() === "malaysia" || supplierDto.country.toLocaleLowerCase() === "MYS" )
          return false;
        }
  
        return true; // Validation passed for other classification codes
      }
    }
    defaultMessage(args: ValidationArguments) {
      
      return "The Supplier`s State/Country is not according to the standard";
    }
  }
  
  export function IsSupplierCountryForSelfInvoiceValid(
    validationOptions?: ValidationOptions,
  ) {
    return function (object: Object, propertyName: string) {
      registerDecorator({
        name: "isSupplierCountryForSelfInvoiceValid",
        target: object.constructor,
        propertyName: propertyName,
        constraints: [],
        options: validationOptions,
        validator: SupplierCountryForSelfInvoiceValidator,
      });
    };
  }
  