const mappingConfig = {
    uniqueIdentifier: 'partyReqInvoiceId',
    expectedHeaders: ["partyReqInvoiceId","origPartyReqInvId","partyId","partyType","invoiceType","invClassification","partyMsicCode","taxTypeDescription","totalExcludingTax","totalIncludingTax","partyRequestDate","invoiceDate","businessActivityDescription","invoiceVersion","invoicePurpose","countryCode","invoiceCurrencyCode","freqOfBill","billingStartDate","billingEndDate","exchangeRate","paymentMode","buyerType","buyerRegistrationNo","buyerMykadIdNo","buyerPassportNumber","buyerSst_registrationNumber","buyerTIN","buyerName","buyerAddress","buyerEmail","buyerWebsite","buyerContactNumber","serialNo","hsCode","productDescription","productTariffCode","classification","quantity","measurement","currency","unitPrice","discountRate","discountAmount","taxType","taxAmount","taxRate","amountExemptedTax","detailsOfTaxExemtion","subTotal"],
    invoice: [
        {
            fieldName: 'partyReqInvoiceId',
            type: 'string'
        },
        {
            fieldName: 'origPartyReqInvId',
            type: 'string'
        },
        {
            fieldName: 'partyId',
            type: 'string'
        },
        {
            fieldName: 'partyType',
            type: 'string'
        },
        {
            fieldName: 'invoiceType',
            type: 'string'
        },
        {
            fieldName: 'invClassification',
            type: 'string'
        },
        {
            fieldName: 'partyMsicCode',
            type: 'string'
        },
        {
            fieldName: 'taxTypeDescription',
            type: 'string'
        },
        {
            fieldName: 'totalExcludingTax',
            type: 'number'
        },
        {
            fieldName: 'totalIncludingTax',
            type: 'number'
        },
        {
            fieldName: 'partyRequestDate',
            type: 'date'
        },
        {
            fieldName: 'invoiceDate',
            type: 'date'
        },
        {
            fieldName: 'businessActivityDescription',
            type: 'string'
        },
        {
            fieldName: 'invoiceVersion',
            type: 'string'
        },
        {
            fieldName: 'invoicePurpose',
            type: 'string'
        },
        {
            fieldName: 'countryCode',
            type: 'string'
        },
        {
            fieldName: 'invoiceCurrencyCode',
            type: 'string'
        },
        {
            fieldName: 'freqOfBill',
            type: 'string'
        },
        {
            fieldName: 'billingStartDate',
            type: 'string'
        },
        {
            fieldName: 'billingEndDate',
            type: 'string'
        },
        {
            fieldName: 'exchangeRate',
            type: 'number'
        },
        {
            fieldName: 'paymentMode',
            type: 'string'
        },
        {
            fieldName: 'buyerType',
            type: 'string'
        },
        {
            fieldName: 'buyerRegistrationNo',
            type: 'string'
        },
        {
            fieldName: 'buyerMykadIdNo',
            type: 'string'
        },
        {
            fieldName: 'buyerPassportNumber',
            type: 'string'
        },
        {
            fieldName: 'buyerSst_registrationNumber',
            type: 'string'
        },
        {
            fieldName: 'buyerTIN',
            type: 'string'
        },
        {
            fieldName: 'buyerName',
            type: 'string'
        },
        {
            fieldName: 'buyerAddress',
            type: 'string'
        },
        {
            fieldName: 'buyerEmail',
            type: 'string'
        },
        {
            fieldName: 'buyerWebsite',
            type: 'string'
        },
        {
            fieldName: 'buyerContactNumber',
            type: 'string'
        }
    ]
    ,
    invoiceDetails: [
        {
            fieldName: 'hsCode',
            type: 'string'
        },
        {
            fieldName: 'productDescription',
            type: 'string'
        },
        {
            fieldName: 'productTariffCode',
            type: 'string'
        },
        {
            fieldName: 'classification',
            type: 'string'
        },
        {
            fieldName: 'quantity',
            type: 'number'
        },
        {
            fieldName: 'measurement',
            type: 'string'
        },
        {
            fieldName: 'currency',
            type: 'string'
        },
        {
            fieldName: 'unitPrice',
            type: 'number'
        },
        {
            fieldName: 'discountRate',
            type: 'number'
        },
        {
            fieldName: 'discountAmount',
            type: 'number'
        },
        {
            fieldName: 'taxType',
            type: 'string'
        },
        {
            fieldName: 'taxAmount',
            type: 'number'
        },
        {
            fieldName: 'taxRate',
            type: 'number'
        },
        {
            fieldName: 'amountExemptedTax',
            type: 'number'
        },
        {
            fieldName: 'detailsOfTaxExemtion',
            type: 'string'
        },
        {
            fieldName: 'subTotal',
            type: 'number'
        }
    ]
};

module.exports = mappingConfig;