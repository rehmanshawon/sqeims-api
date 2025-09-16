import {
  ValidationArguments,
  ValidatorConstraint,
  ValidatorConstraintInterface,
} from "class-validator";
import { IinvoiceDto } from "../dto/base/Iinvoice.dto";
import { Injectable } from "@nestjs/common";
import { InvoiceService } from "../services/invoice.service";

@ValidatorConstraint({ name: "duplicationOfPrepaymentReferenceNumber", async: true })
@Injectable()
export class DuplicationOfPrepaymentReferenceNumber implements ValidatorConstraintInterface {
  private errorMessage: string = "";

  constructor(
    protected readonly invoiceService: InvoiceService
  ) { 
  }

  async validate(value: number, args: ValidationArguments) {
    const invoiceDto = args.object as IinvoiceDto;
    const prepaymentReferenceNumber: string = (args.object as any)["prepaymentReferenceNumber"];

    if(prepaymentReferenceNumber) {
      const invoiceDetails = await this.invoiceService.findOneByPrepaymentRefNumber(prepaymentReferenceNumber);
      if(invoiceDetails) return false
    }
    return true
  }

  defaultMessage(validationArguments?: ValidationArguments): string {
    return this.errorMessage || "Duplicate prepaymentReferenceNumber in this eInvoice"
  }
}
