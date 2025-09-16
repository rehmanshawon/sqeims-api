import { Injectable } from "@nestjs/common";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";

@Injectable()
export abstract class ICsvToDtoParser {
  abstract parseToCreateInvoiceDto(csvString: string): CreateInvoiceDto[];
}