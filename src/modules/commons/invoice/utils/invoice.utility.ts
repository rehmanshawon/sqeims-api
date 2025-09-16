import { CreateInvoiceDto } from "../dto/invoice.dto";
import { InvoiceDetailsUtility } from "./invoice-details.utility";

interface InvoiceTotals {
  totalNetAmount: number;
  totalExcludingTax: number;
  totalIncludingTax: number;
}


export class InvoiceUtility {
  public static getSubtotal(invoiceDto: CreateInvoiceDto,): number {
    let totalAmount = 0;
    invoiceDto?.invoiceDetails?.forEach((detail) => {
      const { calculatedLineTotal: lineTotal } =
        InvoiceDetailsUtility.getLineAmounts(detail as any);

      totalAmount += Number(lineTotal);
    });
    return Number(totalAmount);
  }

  public static getInvoiceCharges(invoice: CreateInvoiceDto) {
    return invoice.totalFeeChargeAmount || 0;
  }

  public static getTotalAdditionalDiscounts(invoice: CreateInvoiceDto) {
    return invoice.totalAdditionalDiscountAmount || 0;
  }

  public static getTotalLineIncludingTax(invoice: CreateInvoiceDto) {
    return (invoice.invoiceDetails ||[]).reduce((sum, detail)=> sum+detail.lineTotalExcludingTax+detail.taxAmount, 0);
  }
  public static getTotalLineExcludingTax(invoice: CreateInvoiceDto) {
    return (invoice.invoiceDetails ||[]).reduce((sum, detail)=> sum+detail.lineTotalExcludingTax, 0);
  }

  public static getTotalLineTax(invoice: CreateInvoiceDto) {
    return (invoice.invoiceDetails ||[]).reduce((sum, detail)=> sum+detail.taxAmount, 0);
  }

  public static getInvoiceAmounts(
    invoice: CreateInvoiceDto,
  ): InvoiceTotals {
    const totalNetAmount = Number(this.getTotalLineExcludingTax(invoice));
    const totalExcludingTax = totalNetAmount - Number(this.getTotalAdditionalDiscounts(invoice)) + Number(this.getInvoiceCharges(invoice));
    const totalIncludingTax = totalExcludingTax + Number(this.getTotalLineTax(invoice)) - (invoice.amountExemptedTax || 0);
    console.log('totalNetAmount', totalNetAmount, 'totalExcludingTax',totalExcludingTax, 'totalIncludingTax', totalIncludingTax)
    return {
      totalNetAmount,
      totalExcludingTax,
      totalIncludingTax
    };
  }

  public static getTotalPayableAmount(invoice: CreateInvoiceDto): number {
    return invoice.totalIncludingTax - (invoice.prepaymentAmount || 0) + invoice.roundingAmount
  }
}
