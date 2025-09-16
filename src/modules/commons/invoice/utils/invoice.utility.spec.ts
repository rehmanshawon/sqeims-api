import { InvoiceDetailsDto } from '../dto/invoice-details.dto';
import { CreateInvoiceDto } from '../dto/invoice.dto';
import { InvoiceUtility } from './invoice.utility';

describe('InvoiceUtility', () => {
  let invoiceDto: CreateInvoiceDto;

  beforeEach(() => {
    invoiceDto = {
      invoiceDetails: [
        { lineTotalExcludingTax: 100, taxAmount: 10, subTotal: 110 } as InvoiceDetailsDto,
        { lineTotalExcludingTax: 200, taxAmount: 20, subTotal: 220 } as InvoiceDetailsDto,
      ],
      totalFeeChargeAmount: 50,
      totalAdditionalDiscountAmount: 30,
      amountExemptedTax: 10,
    } as CreateInvoiceDto;
  });

  it('should calculate the subtotal correctly', () => {
    const subtotal = InvoiceUtility.getSubtotal(invoiceDto);
    expect(subtotal).toBe(300);
  });

  it('should return the total charges', () => {
    const totalCharges = InvoiceUtility.getInvoiceCharges(invoiceDto);
    expect(totalCharges).toBe(50);
  });

  it('should return the total additional discounts', () => {
    const totalDiscounts = InvoiceUtility.getTotalAdditionalDiscounts(invoiceDto);
    expect(totalDiscounts).toBe(30);
  });

  it('should calculate the total line including tax', () => {
    const totalLineIncludingTax = InvoiceUtility.getTotalLineIncludingTax(invoiceDto);
    expect(totalLineIncludingTax).toBe(330);
  });

  it('should calculate the total line excluding tax', () => {
    const totalLineExcludingTax = InvoiceUtility.getTotalLineExcludingTax(invoiceDto);
    expect(totalLineExcludingTax).toBe(300);
  });

  it('should calculate the total line tax', () => {
    const totalLineTax = InvoiceUtility.getTotalLineTax(invoiceDto);
    expect(totalLineTax).toBe(30);
  });

  it('should calculate the invoice amounts correctly', () => {
    const invoiceAmounts = InvoiceUtility.getInvoiceAmounts(invoiceDto);
    expect(invoiceAmounts.totalNetAmount).toBe(330);
    expect(invoiceAmounts.totalExcludingTax).toBe(310);
    expect(invoiceAmounts.totalIncludingTax).toBe(300);
  });
});