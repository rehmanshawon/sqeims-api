import ClassificationResponse from "./classification.response";
import PartyResponse from "./party.response";
export class InvoiceItem {
  productDescription: string;
  quantity?: number;
  unitPrice: number;
  totalDiscountAmount?: number;
  taxAmount: number;
  measurement?: string;
  productTariffCode?: string;
  classification?: ClassificationResponse;

}
export class InvoiceDetailsResponse {
  uuid: string;
  invoiceType: string;
  eInvoiceNo: string;
  eInvoiceDate: Date;
  eInvoiceTime: string;
  invoiceDate: Date;
  invoiceVersion: string;
  classification: string;
  isConsolidated: boolean;
  isSelfInvoice: boolean;
  IrbmUIN: string;
  originalInvRefNo: any[] = [];
  originaleInvoiceDate: Date;
  validatedDateTime: Date;
  supplier: PartyResponse;
  buyer: PartyResponse;
  eInvoiceStatus: string;
  currency: string;
  exchangeRate: string;
  subTotal: number;
  totalDiscountAmount: number;
  totalPayableAmount: number;
  totalExcludingTax: number;
  totalIncludingTax: number;
  qrCodeLink: string;
  invoiceItems: InvoiceItem[] = [];
  childInvoiceList: InvoiceDetailsResponse[] = [];
  errors: any[] = [];
  timeLineResponse: any[] = [];
  auditLog: any[] = [];
  issuerDigitalSignature: string;
  // New fields
}

export class InvoiceStatusResponse {
  eInvoiceStatus: string;
  eInvoiceNo: string;
  invoiceType?: string;
}
