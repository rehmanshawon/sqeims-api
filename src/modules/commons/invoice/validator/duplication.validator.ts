import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";
import { IinvoiceDto } from "../dto/base/Iinvoice.dto";
import { InvoiceService } from "../services/invoice.service";
import { Injectable, HttpStatus } from "@nestjs/common";
import { CustomValidationException } from "src/common/exceptions/custom-validation.exception";
import dayjs from "dayjs";
import { InvoiceTypeService } from "src/modules/commons/sqeims-core/services/invoice-type.service";
import { InvoiceType } from "src/modules/commons/invoice/constants/invoice-type";
import { EInvoiceStatus } from "../constants/e-invoice-status";
import { DataMappingService } from "src/modules/data_mapping/services/data_mapping.service";

/*
TO DO : (** refectoring note) this validation checkings need to transfer later on the service
        Fact: DTO don't know anything about the data, which has depnedency on the database
*/
@ValidatorConstraint({ name: "duplicationValidation", async: true })
@Injectable()
export class DuplicationValidation implements ValidatorConstraintInterface {
  private errorMessage: string = "";

  constructor(
    protected readonly invoiceService: InvoiceService,
    private readonly invoiceTypeService: InvoiceTypeService,
    private readonly dataMappingService: DataMappingService,
  ) { }

  buildEInvoiceYear(eInvoiceNo: string, eInvoiceYear: string, companyCode: string) {
    return `${eInvoiceNo}-${eInvoiceYear}-${companyCode}`
  }

  async validate(value: number, args: ValidationArguments) {
    const invoiceDto = args.object as IinvoiceDto;
    const eInvoiceNo: string = (args.object as any)["eInvoiceNo"];
    const formattedDate = dayjs(invoiceDto.eInvoiceDate, "YYYY-MM-DD");
    const eInvoiceYear = formattedDate.year();

    if (!(eInvoiceNo && eInvoiceYear && invoiceDto.companyCode)) {
      this.errorMessage = "eInvoiceNo, eInvoiceYear and companyCode are required."
      return false
    }

    // * companyCode has it's own validator in company.validator.ts

    if (!isNaN(eInvoiceYear)) {
      const existingInvoiceInSameYear =
        await this.invoiceService.getExistingInvoiceInSameYear(
          eInvoiceNo,
          eInvoiceYear,
          invoiceDto.companyCode,
        );

      if (invoiceDto.invoiceType) {
        invoiceDto.invoiceType = await this.dataMappingService.findIRBMCode(invoiceDto.invoiceType, 'core_invoice_type', invoiceDto.companyCode) || invoiceDto.invoiceType;
      }
      const invoiceType = await this.invoiceTypeService.getInvoiceTypeEntity(invoiceDto.invoiceType);

      if (existingInvoiceInSameYear) {
        if (
          existingInvoiceInSameYear?.eInvoiceStatus?.toLowerCase()?.trim() ===
          EInvoiceStatus.VALIDATED || existingInvoiceInSameYear?.eInvoiceStatus?.toLowerCase()?.trim() ===
          EInvoiceStatus.ACCEPTED
        ) {
          //DD.MM.YYYY
          const eInvoiceDate = dayjs(existingInvoiceInSameYear.validatedDateTime).format("DD MMM YYYY, HH:mm:ss")
          // const eInvoiceDateFormat =
          //   String(eInvoiceDate.getDate()).padStart(
          //     2,
          //     "0",
          //   ) +
          //   "." +
          //   String(
          //     eInvoiceDate.getMonth() + 1,
          //   ).padStart(2, "0") +
          //   "." +
          //   eInvoiceDate.getFullYear();

          const errorMessage =
            "The " +
            this.getInvoiceTypeFromEnum(invoiceType.invoiceTypeCode) +
            " has been validated by IRBM on " +
            eInvoiceDate +
            " and it’s a duplicate";

          throw new CustomValidationException(
            "eInvoiceNo",
            errorMessage,
            HttpStatus.BAD_REQUEST,
          );
        } else if (
          existingInvoiceInSameYear?.eInvoiceStatus?.toLowerCase()?.trim() ===
          EInvoiceStatus.SUBMITTED
        ) {

          const response = {
            eInvoiceNo,
            eInvoiceDate: invoiceDto.eInvoiceDate,
            eInvoiceTime: invoiceDto.eInvoiceTime,
            message: "The " +
              this.getInvoiceTypeFromEnum(invoiceType.invoiceTypeCode) +
              "  is already submitted to IRBM successfully on " + existingInvoiceInSameYear.eInvoiceDate + ". We will update the status once we receive IRBM feedback.",
          }
          throw new CustomValidationException("eInvoiceNo", response, HttpStatus.BAD_REQUEST);

        } else if (
          existingInvoiceInSameYear?.eInvoiceStatus?.toLowerCase()?.trim() ===
          EInvoiceStatus.PASSED
        ) {

          const response = {
            eInvoiceNo,
            eInvoiceDate: invoiceDto.eInvoiceDate,
            eInvoiceTime: invoiceDto.eInvoiceTime,
            message: "The " +
              this.getInvoiceTypeFromEnum(invoiceType.invoiceTypeCode) +
              "  has already completed the Pre-validation on " + existingInvoiceInSameYear.eInvoiceDate + " and is currently in the submission stage.",
          }
          throw new CustomValidationException("eInvoiceNo", response, HttpStatus.BAD_REQUEST);

        } else if (
          existingInvoiceInSameYear?.eInvoiceStatus.toLowerCase().trim() ===
          EInvoiceStatus.CANCELLED
        ) {
          throw new CustomValidationException(
            "eInvoiceNo",
            "The " +
            this.getInvoiceTypeFromEnum(invoiceType.invoiceTypeCode) +
            " has already been cancelled",
            HttpStatus.BAD_REQUEST,
          );
        } else if (
         !(existingInvoiceInSameYear?.eInvoiceStatus?.toLowerCase()?.trim() == EInvoiceStatus.INVALID ||
          existingInvoiceInSameYear?.eInvoiceStatus?.toLowerCase()?.trim() == EInvoiceStatus.REJECTED)
        ) {
          this.errorMessage = `Existing eInvoices need to be ${EInvoiceStatus.INVALID} or ${EInvoiceStatus.REJECTED} for re-issuing`
          return false
        }
      }

    }
    return true;
  }

  //Return the InvoiceType ENUM key from the given value
  private getInvoiceTypeFromEnum(iType: string): string {
    return Object.keys(InvoiceType).find((x) => InvoiceType[x] === iType);
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return this.errorMessage || "Duplicate eInvoice"
  }
}
