export enum InvoiceType {
    INVOICE = "01",
    CREDITNOTE = "02",
    DEBITNOTE = "03",
    REFUND = "04",
    SElFBILLEDINVOICE = "11",
    SElFBILLEDCREDITNOTE = "12",
    SElFBILLEDDEBITNOTE = "13",
    SELFBILLEDREFUNDNOTE = "14"
}

// Utility function to check if the passed value is a self-billed type
export function isSelfBilledInvoice(code: string | number): boolean {
    const selfBilledTypes: Set<String> = new Set([
        InvoiceType.SElFBILLEDINVOICE,
        InvoiceType.SElFBILLEDCREDITNOTE,
        InvoiceType.SElFBILLEDDEBITNOTE,
        InvoiceType.SELFBILLEDREFUNDNOTE
    ]);

    const codeStr = String(code)

    return selfBilledTypes.has(codeStr);
}

export function isNote(code: string | number): boolean {
    const noteTypes: Set<String> = new Set([
        InvoiceType.CREDITNOTE,
        InvoiceType.DEBITNOTE,
        InvoiceType.REFUND,
        InvoiceType.SElFBILLEDCREDITNOTE,
        InvoiceType.SElFBILLEDDEBITNOTE,
        InvoiceType.SELFBILLEDREFUNDNOTE
    ]);

    const codeStr = String(code)

    return noteTypes.has(codeStr);
}

export function isCreditNote(code: string | number): boolean {
    const noteTypes: Set<String> = new Set([
        InvoiceType.CREDITNOTE,
        InvoiceType.SElFBILLEDCREDITNOTE,
    ]);

    const codeStr = String(code)

    return noteTypes.has(codeStr);
}

export function isDebitNote(code: string | number): boolean {
    const noteTypes: Set<String> = new Set([
        InvoiceType.DEBITNOTE,
        InvoiceType.SElFBILLEDDEBITNOTE,
    ]);

    const codeStr = String(code)

    return noteTypes.has(codeStr);
}

const fileNameByInvoiceTypeMap = {
    firstPart:{
        [InvoiceType.INVOICE]: 'AR',
        [InvoiceType.CREDITNOTE]: 'AR',
        [InvoiceType.DEBITNOTE]: 'AR',
        [InvoiceType.REFUND]: 'AR',
        [InvoiceType.SElFBILLEDINVOICE]: 'AP',
        [InvoiceType.SElFBILLEDCREDITNOTE]: 'AP',
        [InvoiceType.SElFBILLEDDEBITNOTE]: 'AP',
        [InvoiceType.SELFBILLEDREFUNDNOTE]: 'AP'
    },
    secondPart:{
        [InvoiceType.INVOICE]: 'INV',
        [InvoiceType.CREDITNOTE]: 'CN',
        [InvoiceType.DEBITNOTE]: 'DN',
        [InvoiceType.REFUND]: 'RN',
        [InvoiceType.SElFBILLEDINVOICE]: 'INV',
        [InvoiceType.SElFBILLEDCREDITNOTE]: 'CN',
        [InvoiceType.SElFBILLEDDEBITNOTE]: 'DN',
        [InvoiceType.SELFBILLEDREFUNDNOTE]: 'RN'
    }
}
export function fileNameByInvoiceTypeAndEInvoiceNo(eInvoiceNo: string, invoiceType: InvoiceType|string): string {
    const firstPart= fileNameByInvoiceTypeMap.firstPart[invoiceType];
    const secondPart= fileNameByInvoiceTypeMap.secondPart[invoiceType];
    return `${firstPart?(firstPart+'-'):''}${secondPart?(secondPart+'-'):''}${eInvoiceNo}`;
}

export function taxByInvoiceTypeAndEInvoiceNo(eInvoiceNo: string, invoiceType: InvoiceType|string): string {
    return `TAX ${invoiceType?(invoiceType.toUpperCase()):''} ${eInvoiceNo}`;
}
