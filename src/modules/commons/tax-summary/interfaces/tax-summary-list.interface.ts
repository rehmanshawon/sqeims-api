interface TaxDetail {
  taxRate: string;
  taxAmount: string;
}

interface TaxTypeGroup {
  [taxType: string]: TaxDetail[];
}

export interface TaxSummaryListInterface {
  eInvoiceNo: string;
  validationDate: string;
  entity: string;
  invoiceType: string;
  taxes: TaxTypeGroup;
}