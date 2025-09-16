import { HttpStatus } from "@nestjs/common";

export class ResponseToSend {
    UUID?: string;
    irbmStatus?: string;
    eInvoiceNumber: string;
    eInvoiceDate: string;
    eInvoiceTime: string;
    qrCodeLink?: string;
  };

export class InvoiceRO {
    statusCode: HttpStatus;
    data: ResponseToSend;
    message: string;
}