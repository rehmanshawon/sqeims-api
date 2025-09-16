import {
  ValidatorConstraint,
  ValidatorConstraintInterface,
  ValidationArguments,
  ValidationOptions,
  registerDecorator,
} from "class-validator";
import { InvoiceDetailsDto } from "../dto/invoice-details.dto";
import { IinvoiceDto } from "../dto/base/Iinvoice.dto";
import { InvoiceType } from "src/modules/commons/invoice/constants/invoice-type";
import { CommonUtility } from "../utils/common.utility";
import { ClassificationService } from "src/modules/commons/sqeims-core/services/classification.service";
import { DTORegExp } from "src/common/validators/dtoValidator";

@ValidatorConstraint({ name: "isConsolidatedEInvoiceDateValid", async: false })
export class ConsolidatedBuyersEInvoiceDateValidator
  implements ValidatorConstraintInterface {
  private isConsolidated: boolean = false;
  constructor(
    private readonly classificationService: ClassificationService
  ) { }
  async validate(value: string, args: ValidationArguments) {
    const invoiceDetails = (args.object as any)[
      "invoiceDetails"
    ] as InvoiceDetailsDto[];

    const invoiceDto = args.object as IinvoiceDto;
    if (invoiceDetails?.length > 0 && invoiceDetails[0]?.classification) {
      const classificationInput = invoiceDetails[0].classification;
      const classification =
        await this.classificationService.getClassificationEntity(
          classificationInput,
        );
      this.isConsolidated =
        CommonUtility.isConsolidatedInvoice(classification);
      if (this.isConsolidated) {
        const invDate = new Date(invoiceDto.eInvoiceDate);

        const currentDate = new Date();
        if (
          invoiceDto.invoiceType === InvoiceType.INVOICE ||
          invoiceDto.invoiceType === InvoiceType.CREDITNOTE ||
          invoiceDto.invoiceType === InvoiceType.DEBITNOTE ||
          invoiceDto.invoiceType === InvoiceType.REFUND ||
          invoiceDto.invoiceType === InvoiceType.SElFBILLEDINVOICE ||
          invoiceDto.invoiceType === InvoiceType.SElFBILLEDCREDITNOTE ||
          invoiceDto.invoiceType === InvoiceType.SElFBILLEDDEBITNOTE ||
          invoiceDto.invoiceType === InvoiceType.SELFBILLEDREFUNDNOTE
        ) {
          const nextMonth =
            currentDate.getMonth() == 11
              ? new Date(currentDate.getFullYear() + 1, 0, 1)
              : new Date(
                currentDate.getFullYear(),
                currentDate.getMonth() + 1,
                1,
              );
          if (
            invDate.getFullYear() === currentDate.getFullYear() ||
            invDate.getFullYear() < currentDate.getFullYear()
          ) {
            if (nextMonth.getMonth() + 1 == invDate.getMonth() + 1) {
              if (invDate.getDate() <= 7) {
                return true;
              } else {
                return false;
              }
            } else {
              if (currentDate.getMonth() + 1 == invDate.getMonth() + 1) {
                return true;
              } else {
                return false;
              };
            }
          } else {
            return false;
          }
        } else return false;
      } else {
        if (!invoiceDto.eInvoiceDate) {
          return false;
        }
      }
    }
    return true; // Validation passed for other classification codes
  }
  defaultMessage(args: ValidationArguments) {
    const invoiceDto: IinvoiceDto = args.value;
    if (this.isConsolidated) {
      return "The consolidated e-Invoice date is not within the timeframe.";
    } else {
      return "The e-Invoice date  is not in standard format:required";
      // return '';
    }
  }
}

export function IsConsolidatedEInvoiceDateValid(
  validationOptions?: ValidationOptions,
) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: "isConsolidatedEInvoiceDateValid",
      target: object.constructor,
      propertyName: propertyName,
      constraints: [],
      options: validationOptions,
      validator: ConsolidatedBuyersEInvoiceDateValidator,
    });
  };
}


export function IsConsolidatedEInvoiceTimeValid(validationOptions?: ValidationOptions,) {
  return function (object: Object, propertyName: string) {
    registerDecorator({
      name: 'isCustomString',
      target: object.constructor,
      propertyName: propertyName,
      options: validationOptions,
      validator: {
        validate(value: any, args: ValidationArguments) {
          if (typeof value !== 'string') {
            return false;
          }
          if (value.length > 9) {
            return false;
          }
          const regex = DTORegExp.ONLY_TIME_WITH_Z.regex;
          const regex2 = DTORegExp.ONLY_TIME_FORMAT.regex;
          if (!(regex.test(value) || regex2.test(value))) {
            return false;
          }
          return true;
        },
        defaultMessage(args: ValidationArguments) {
          return 'The e-invoice Date/e-Invoice Time is not in the standard format.';
        },
      },
    });
  };
}
