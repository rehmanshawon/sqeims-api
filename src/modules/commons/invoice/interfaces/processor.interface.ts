import { Source } from "../entities/enum/source.enum";
import { CreateInvoiceResponseDto } from "../dto/invoice-create.response";
import { CreateInvoiceDto } from "../dto/invoice.dto";

export interface Processor {
  validate(dto: CreateInvoiceDto,source: Source): Promise<any>;
  create(dto: CreateInvoiceDto,source: Source): Promise<any>;
  submit(createResponse: CreateInvoiceResponseDto): Promise<any>;
}