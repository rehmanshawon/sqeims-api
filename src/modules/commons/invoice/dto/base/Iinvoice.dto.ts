import { InvoiceDetailsDto } from "../invoice-details.dto";
import { BuyerDto } from "../buyer.dto";
import { SupplierDto } from "../supplier.dto";

export interface IinvoiceDto {
    eInvoiceNo: string;
    // subTotal: number;
    totalExcludingTax: number;

    supplierDetails: SupplierDto;
    buyerDetails: BuyerDto;
    eInvoiceDate: string;
    eInvoiceTime: string;
    invoiceType: string;
    invoiceDetails: InvoiceDetailsDto[];
    companyCode: string
}