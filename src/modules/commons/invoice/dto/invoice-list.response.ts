export class InvoiceListResponseDto {
  eInvoiceNo?: string;
  eInvoiceDate?: string;
  lastActionTime?: string;
  validationStatus?: string;
  uuid?: string;
  isConsolidated?: boolean;
  isSelfInvoice?: boolean;
  department?: {
    id: number;
    name: string;
  };
  invoiceType?: {
    invoiceTypeCode: string;
    invoiceTypeExample: string;
  };
}
