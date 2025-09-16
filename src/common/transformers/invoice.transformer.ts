export const invoiceTransformer = (data) => {
  if (!Array.isArray(data?.invoiceDetails)) {
    data.invoiceDetails = [data?.invoiceDetails];
  }
  if (!Array.isArray(data?.totalAdditionalDiscountDetails)) {
    data.totalAdditionalDiscountDetails = [data?.totalAdditionalDiscountDetails];
  }
  if (!Array.isArray(data?.feeChargeDetails)) {
    data.feeChargeDetails = [data?.feeChargeDetails];
  }
  const invoiceDetails = (data?.invoiceDetails || []).map((invoiceDetail) => {
    if(!invoiceDetail){
      return;
    }
    if (!Array.isArray(invoiceDetail?.taxAmountDetails)) {
      invoiceDetail.taxAmountDetails = [invoiceDetail?.taxAmountDetails];
    }
    if (!Array.isArray(invoiceDetail?.totalDiscountDetails)) {
      invoiceDetail.totalDiscountDetails = [invoiceDetail?.totalDiscountDetails];
    }
    if (!Array.isArray(invoiceDetail?.feeChargeDetails)) {
      invoiceDetail.feeChargeDetails = [invoiceDetail?.feeChargeDetails];
    }
    return {
      ...invoiceDetail,
      quantity: invoiceDetail?.quantity && Number(invoiceDetail?.quantity),
      unitPrice: invoiceDetail?.unitPrice && Number(invoiceDetail?.unitPrice),
      totalDiscountAmount:
        invoiceDetail?.totalDiscountAmount && Number(invoiceDetail?.totalDiscountAmount),
      discountRate:
        invoiceDetail?.discountRate && Number(invoiceDetail?.discountRate),
      // taxAmount: invoiceDetail?.taxAmount && Number(invoiceDetail?.taxAmount),
      lineTotalExcludingTax: invoiceDetail?.lineTotalExcludingTax && Number(invoiceDetail?.lineTotalExcludingTax),
      totalFeeChargeAmount: invoiceDetail?.totalFeeChargeAmount && Number(invoiceDetail?.totalFeeChargeAmount),
      feeChargeDetails: (invoiceDetail?.feeChargeDetails || []).map((chargeDetail)=>({
        ...chargeDetail,
        rate: chargeDetail?.rate && Number(chargeDetail.rate),
        amount: chargeDetail?.amount && Number(chargeDetail.amount),
      })),
      taxAmount: invoiceDetail?.taxAmount && Number(invoiceDetail?.taxAmount),
      taxAmountDetails: (invoiceDetail?.taxAmountDetails || []).map((taxAmountDetail)=>({
        ...taxAmountDetail,
        rate: taxAmountDetail?.rate && Number(taxAmountDetail.rate),
        amount: taxAmountDetail?.amount && Number(taxAmountDetail.amount),
      })),
      // amountExemptedTax:
      //   invoiceDetail?.amountExemptedTax &&
      //   Number(invoiceDetail?.amountExemptedTax),
      // lineTotal: invoiceDetail?.lineTotal && Number(invoiceDetail?.lineTotal),
      subTotal: invoiceDetail?.subTotal && Number(invoiceDetail?.subTotal),
    };
  });

  return {
    ...data,
    eInvoiceNo: data?.eInvoiceNo && String(data?.eInvoiceNo),
    invoiceType: data?.eInvoiceNo && String(data?.invoiceType),
    price: data?.price && Number(data?.price),
    totalAdditionalDiscountAmount: 
      data?.totalAdditionalDiscountAmount && Number(data?.totalAdditionalDiscountAmount),
    roundingAmount: 
      data?.roundingAmount && Number(data?.roundingAmount),
    amountExemptedTax: 
      data?.amountExemptedTax && Number(data?.amountExemptedTax),
    prepaymentAmount: 
      data?.prepaymentAmount && Number(data?.prepaymentAmount),
    totalFeeChargeAmount: 
      data?.totalFeeChargeAmount && Number(data?.totalFeeChargeAmount),
    feeChargeDetails: (data?.feeChargeDetails || []).map((chargeDetail)=>({
      ...chargeDetail,
      rate: chargeDetail?.rate && Number(chargeDetail.rate),
      amount: chargeDetail?.amount && Number(chargeDetail.amount),
    })),
    totalPayableAmount: 
      data?.totalPayableAmount && Number(data?.totalPayableAmount),
    totalNetAmount: 
      data?.totalNetAmount && Number(data?.totalNetAmount),
    totalExcludingTax:
      data?.totalExcludingTax && Number(data?.totalExcludingTax),
    totalIncludingTax:
      data?.totalIncludingTax && Number(data?.totalIncludingTax),
    subTotal: data?.subTotal && Number(data?.subTotal),
    invoiceDetails,
  };
};
