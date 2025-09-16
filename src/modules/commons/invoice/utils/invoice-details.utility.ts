import InvoiceDetailsEntity from "../entities/invoice-details.entity";

interface ILineTotals {
  calculatedLineTotal: number;
  calculatedTaxAmount: number;
  lineTotalExcludingTax: number;
  lineTotalIncludingTax: number;
}

export class InvoiceDetailsUtility {

  public static getTotalCharges( lineItem: InvoiceDetailsEntity){
    return lineItem.totalFeeChargeAmount || 0;
  }

  public static getTotalDiscounts(lineItem: InvoiceDetailsEntity){
    return lineItem.totalDiscountAmount || 0;
  }

  public static getTotalTax(lineItem: InvoiceDetailsEntity){
    return lineItem.taxAmount || 0;
  }

  public static getLineAmounts(
    lineItem: InvoiceDetailsEntity
  ): ILineTotals {
    let calculatedTaxAmount: number = this.getTotalTax(lineItem);

    const calculatedLineTotal = Number(lineItem?.quantity || 0) * Number(lineItem?.unitPrice || 0);
    const excludingTax = Number(calculatedLineTotal || 0) - Number(this.getTotalDiscounts(lineItem)) + Number(this.getTotalCharges(lineItem));
    const includingTax = excludingTax + Number(calculatedTaxAmount);

    return {
      calculatedLineTotal,
      calculatedTaxAmount,
      lineTotalExcludingTax: excludingTax,
      lineTotalIncludingTax: includingTax,
    };
  }
}
