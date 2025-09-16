import {
  creatRefundNote,
  createCreditNode,
  createDebitNote,
  createInvoice,
  createSelfBilled,
  createSelfBilledRefundNote,
} from "../constants/urls-for-audit";

export class Utility {
  static isEInvoiceRequest(requestUrl: string, httpMethod: string) {
    const allowedUrls = [
      createInvoice,
      createCreditNode,
      createDebitNote,
      creatRefundNote,
      createSelfBilled,
      createSelfBilledRefundNote,
    ];

    if (
      allowedUrls.some((u) => u.url == requestUrl && u.httpMethod == httpMethod)
    ) {
      return true;
    }
    return false;
  }
}
