import { randomInt } from "crypto";
import dayjs from "dayjs"

const date = dayjs().format('YYYY-MM-DD');

export const invoicePayload = {
  normalInvoice: (eInvoiceNo: string) => ({
    "eInvoiceNo": eInvoiceNo,
    "originalInvRefNo": "NA",
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "01",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-05",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "refNoOfCustomForm_2": "",
    "supplierDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "47721",
      "businessActivityDescription": "Stores specialized in retail sale of pharmaceuticals, medical and orthopaedic goods",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "Mid Valley City, Lingkaran Syed Putra",
      "postCode": "42000",
      "city": "Kuala Lumpur",
      "state": "10",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "AEON CO. (M) BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "55100",
      "city": "KUALA LUMPUR",
      "state": "14",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "registrationNo": "",
      "passportNumber": "",
      "mykadIdNo": "",
      "armyNumber": "",
      "partyIdentificationType": "",
      "addressLine1": "",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "",
      "city": "",
      "state": "",
      "country": "",
      "name": ""
    },
    "invoiceDetails": [
      {
        "classification": "022",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxType": "06",
        "taxRate": 0,
        "taxAmount": 0,
        "quantity": 7,
        "measurement": "",
        "discountRate": 0,
        "discountAmount": 0,
        "productTariffCode": "",
        "originCountry": "",
        "feeChargeRate": 0,
        "feeChargeAmount": 0,
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  }),
  creditNote: {
    "eInvoiceNo": `V2-CI-V-${date}-${randomInt(500)}`,
    "originalInvRefNo": "NA",
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "02",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-05",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "refNoOfCustomForm_2": "",
    "supplierDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "47721",
      "businessActivityDescription": "Stores specialized in retail sale of pharmaceuticals, medical and orthopaedic goods",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "Mid Valley City, Lingkaran Syed Putra",
      "postCode": "42000",
      "city": "Kuala Lumpur",
      "state": "10",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "AEON CO. (M) BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "55100",
      "city": "KUALA LUMPUR",
      "state": "14",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "registrationNo": "",
      "passportNumber": "",
      "mykadIdNo": "",
      "armyNumber": "",
      "partyIdentificationType": "",
      "addressLine1": "",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "",
      "city": "",
      "state": "",
      "country": "",
      "name": ""
    },
    "invoiceDetails": [
      {
        "classification": "022",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxType": "06",
        "taxRate": 0,
        "taxAmount": 0,
        "quantity": 7,
        "measurement": "",
        "discountRate": 0,
        "discountAmount": 0,
        "productTariffCode": "",
        "originCountry": "",
        "feeChargeRate": 0,
        "feeChargeAmount": 0,
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  debitNote: {
    "eInvoiceNo": `V2-CI-V-${date}-${randomInt(500)}`,
    "originalInvRefNo": "NA",
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "03",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-05",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "refNoOfCustomForm_2": "",
    "supplierDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "47721",
      "businessActivityDescription": "Stores specialized in retail sale of pharmaceuticals, medical and orthopaedic goods",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "Mid Valley City, Lingkaran Syed Putra",
      "postCode": "42000",
      "city": "Kuala Lumpur",
      "state": "10",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "AEON CO. (M) BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "55100",
      "city": "KUALA LUMPUR",
      "state": "14",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "registrationNo": "",
      "passportNumber": "",
      "mykadIdNo": "",
      "armyNumber": "",
      "partyIdentificationType": "",
      "addressLine1": "",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "",
      "city": "",
      "state": "",
      "country": "",
      "name": ""
    },
    "invoiceDetails": [
      {
        "classification": "022",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxType": "06",
        "taxRate": 0,
        "taxAmount": 0,
        "quantity": 7,
        "measurement": "",
        "discountRate": 0,
        "discountAmount": 0,
        "productTariffCode": "",
        "originCountry": "",
        "feeChargeRate": 0,
        "feeChargeAmount": 0,
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  refundNote: {
    "eInvoiceNo": `V2-CI-V-${date}-${randomInt(500)}`,
    "originalInvRefNo": "NA",
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "04",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-05",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "refNoOfCustomForm_2": "",
    "supplierDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "47721",
      "businessActivityDescription": "Stores specialized in retail sale of pharmaceuticals, medical and orthopaedic goods",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "Mid Valley City, Lingkaran Syed Putra",
      "postCode": "42000",
      "city": "Kuala Lumpur",
      "state": "10",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "AEON CO. (M) BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "55100",
      "city": "KUALA LUMPUR",
      "state": "14",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "registrationNo": "",
      "passportNumber": "",
      "mykadIdNo": "",
      "armyNumber": "",
      "partyIdentificationType": "",
      "addressLine1": "",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "",
      "city": "",
      "state": "",
      "country": "",
      "name": ""
    },
    "invoiceDetails": [
      {
        "classification": "022",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxType": "06",
        "taxRate": 0,
        "taxAmount": 0,
        "quantity": 7,
        "measurement": "",
        "discountRate": 0,
        "discountAmount": 0,
        "productTariffCode": "",
        "originCountry": "",
        "feeChargeRate": 0,
        "feeChargeAmount": 0,
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  consolidatedInvoiceSingleLineItem: (eInvoiceNo: string) => ({
    "eInvoiceNo": eInvoiceNo,
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "01",
    "billRefNumber": " ",
    "exchangeRate": "1.0",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 42700.81,
    "totalIncludingTax": 42700.81,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 42700.81,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "refNoOfCustomForm_2": "",
    "supplierDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "47721",
      "businessActivityDescription": "Stores specialized in retail sale of pharmaceuticals, medical and orthopaedic goods",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "Mid Valley City, Lingkaran Syed Putra",
      "postCode": "42000",
      "city": "Kuala Lumpur",
      "state": "10",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "General Public",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "NA",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "NA",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "NA",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "NA",
      "city": "NA",
      "state": "NA",
      "country": "NA",
      "contactNumber": "NA"
    },
    "shippingDetails": {
      "partyIdentificationType": "",
      "city": ""
    },
    "invoiceDetails": [
      {
        "classification": "004",
        "productDescription": "INVB27000000123",
        "unitPrice": 42700.81,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 42700.81,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  }),
  consolidatedInvoiceMultiLineItems: (eInvoiceNo: string) => ({
    "eInvoiceNo": eInvoiceNo,
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "01",
    "billRefNumber": " ",
    "exchangeRate": "1.0",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 172878.14,
    "totalIncludingTax": 172878.14,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 172878.14,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "refNoOfCustomForm_2": "",
    "supplierDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "47721",
      "businessActivityDescription": "Stores specialized in retail sale of pharmaceuticals, medical and orthopaedic goods",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "Mid Valley City, Lingkaran Syed Putra",
      "postCode": "42000",
      "city": "Kuala Lumpur",
      "state": "10",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "General Public",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "NA",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "NA",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "NA",
      "addressLine2": "",
      "addressLine3": "",
      "postCode": "NA",
      "city": "NA",
      "state": "NA",
      "country": "NA",
      "contactNumber": "NA"
    },
    "shippingDetails": {
      "partyIdentificationType": "",
      "city": ""
    },
    "invoiceDetails": [
      {
        "classification": "004",
        "productDescription": "PRC/2450014050 -PRC/2450014058",
        "unitPrice": 42700.81,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 42700.81,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014061",
        "unitPrice": 2791.37,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 2791.37,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014063 -PRC/2450014131",
        "unitPrice": 122214.2,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 122214.2,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014133",
        "unitPrice": 1237.4,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 1237.4,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014136-PRC/2450014137",
        "unitPrice": 1530.58,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 1530.58,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014139",
        "unitPrice": 335.75,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 335.75,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014141",
        "unitPrice": 858.73,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 858.73,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      },
      {
        "classification": "004",
        "productDescription": "PRC/2450014143-PRC/2450014144",
        "unitPrice": 1209.28,
        "taxAmount": 0,
        "quantity": 1,
        "subTotal": 1209.28,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  }),
  cancel: (eInvoiceNo: string) => ({
    irbmUIN: eInvoiceNo,
    reason: "e2e"
  }),
  selfBilledInvoice: {
    "eInvoiceNo": `V2-SBI-V-${date}-${randomInt(500)}`,
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "11",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-14",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "incoterms": "EXW",
    "supplierDetails": {
      "name": "AEON CO. (M) BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "00000",
      "businessActivityDescription": "Not Applicable",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "postCode": "55150",
      "city": "Kuala Lumpur",
      "state": "14",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine2": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine3": "",
      "postCode": "42000",
      "city": "KLANG",
      "state": "10",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "partyIdentificationType": "",
      "city": ""
    },
    "invoiceDetails": [
      {
        "classification": "034",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxAmount": 0,
        "quantity": 7,
        "subTotal": 263.48,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  selfBilledInvoiceCreditNote: {
    "eInvoiceNo": `V2-SBICN-V-${date}-${randomInt(500)}`,
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "12",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-14",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "incoterms": "EXW",
    "supplierDetails": {
      "name": "AEON CO. (M) BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "00000",
      "businessActivityDescription": "Not Applicable",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "postCode": "55150",
      "city": "Kuala Lumpur",
      "state": "14",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine2": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine3": "",
      "postCode": "42000",
      "city": "KLANG",
      "state": "10",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "partyIdentificationType": "",
      "city": ""
    },
    "invoiceDetails": [
      {
        "classification": "034",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxAmount": 0,
        "quantity": 7,
        "subTotal": 263.48,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  selfBilledInvoiceDebitNote: {
    "eInvoiceNo": `V2-SBIDN-V-${date}-${randomInt(500)}`,
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "13",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-14",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "incoterms": "EXW",
    "supplierDetails": {
      "name": "AEON CO. (M) BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "00000",
      "businessActivityDescription": "Not Applicable",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "postCode": "55150",
      "city": "Kuala Lumpur",
      "state": "14",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine2": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine3": "",
      "postCode": "42000",
      "city": "KLANG",
      "state": "10",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "partyIdentificationType": "",
      "city": ""
    },
    "invoiceDetails": [
      {
        "classification": "034",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxAmount": 0,
        "quantity": 7,
        "subTotal": 263.48,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  selfBilledInvoiceRefundNote: {
    "eInvoiceNo": `V2-SBIRN-V-${date}-${randomInt(500)}`,
    "eInvoiceDate": date,
    "eInvoiceTime": "07:48:52Z",
    "invoiceVersion": "1.1",
    "invoiceCurrencyCode": "MYR",
    "invoiceType": "14",
    "billingStartDate": "2024-08-05",
    "billingEndDate": "2024-08-14",
    "billRefNumber": " ",
    "exchangeRate": "1",
    "paymentMode": "",
    "bankAccountNumber": "",
    "paymentTerms": "",
    "prepaymentAmount": 0,
    "prepaymentTime": "",
    "issuerDigitalSignature": "",
    "totalExcludingTax": 963.7,
    "totalIncludingTax": 963.7,
    "roundingAmount": 0,
    "companyCode": "47721",
    "amountExemptedTax": 0,
    "totalPayableAmount": 963.7,
    "totalNetAmount": 0,
    "refNoOfCustomForm_1_9_etc": "",
    "freeTradeAgreement": "",
    "incoterms": "EXW",
    "supplierDetails": {
      "name": "AEON CO. (M) BHD",
      "tin": "e2e-TIN",
      "registrationNo": "201101041883",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tourismTaxRegistrationNumber": "",
      "email": "noreply-odoo@pti-cosmetics.com",
      "contactNumber": "+60 3 2298 1688",
      "msicCode": "00000",
      "businessActivityDescription": "Not Applicable",
      "addressLine1": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI,",
      "addressLine2": "CHERAS,",
      "addressLine3": "LEVEL 3, AEON TAMAN MALURI SHOPPING CENTRE, JALAN JEJAKA, MALURI",
      "postCode": "55150",
      "city": "Kuala Lumpur",
      "state": "14",
      "country": "MYS",
      "partyIdentificationType": "registrationNo"
    },
    "buyerDetails": {
      "name": "PHARMACORE TECHNOLOGY AND INNOVATION SDN BHD",
      "partyIdentificationType": "registrationNo",
      "registrationNo": "199401004213",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "e2e-TIN",
      "email": "",
      "addressLine1": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine2": "LOT UNIT 8, NO. 2, JALAN TUN TEJA 2, PERDANA INDUSTRIAL PARK",
      "addressLine3": "",
      "postCode": "42000",
      "city": "KLANG",
      "state": "10",
      "country": "MYS",
      "contactNumber": "32-1456-927"
    },
    "shippingDetails": {
      "partyIdentificationType": "",
      "city": ""
    },
    "invoiceDetails": [
      {
        "classification": "034",
        "productDescription": "[05015] Malaysia Wardah Exclusive Flawless Cover Cushion 04 Natural 15 g",
        "unitPrice": 37.64,
        "taxAmount": 0,
        "quantity": 7,
        "subTotal": 263.48,
        "measurement": "",
        "productTariffCode": "",
        "originCountry": "",
        "taxAmountDetails": [
          {
            "taxType": "06",
            "amount": 0,
            "rate": 0
          }
        ],
        "feeChargeDetails": [
          {
            "amount": 0,
            "rate": 0
          }
        ],
        "totalDiscountDetails": [
          {}
        ]
      }
    ]
  },
  originalPayload: {
    "eInvoiceNo": "INASV1106002",
    "originalInvRefNo": "",
    "freqOfBill": "04",
    "billRefNumber": "A1234567890",
    "countryCode": "MYS",
    "eInvoiceDate": "2024-11-02",
    "eInvoiceTime": "01:00:00Z",
    "totalExcludingTax": 900.00,
    "totalIncludingTax": 1035.00,
    "roundingAmount": 0,
    "totalPayableAmount": 990.00,
    "totalNetAmount": 900.00,
    "refundNoteReason": "",
    "totalAdditionalDiscountAmount": 0,
    "totalAdditionalDiscountDetails":[{"additionalDiscountAmount": 0, "additionalDiscountReason":"NA"}],
    "totalFeeChargeAmount": 0,
    "feeChargeDetails": [{"amount":0,"reason":""}],
    "smartInvVersion":"1.0.1",
    "invoiceVersion": "1.0",
    "invoicePurpose": "for sales purpose only",
    "invoiceCurrencyCode": "MYR",
    "companyCode": "20213",
    "invoiceType": "01",
    "billingStartDate": "2024-08-21",
    "billingEndDate": "2024-09-21",
    "exchangeRate": "1.0",
    "amountExemptedTax": 0,
    "detailsOfTaxExemtion": "test",
    "paymentMode": "05",
    "bankAccountNumber": "31552704622",
    "prepaymentAmount": 45.00,
    "prepaymentDate": "2024-08-20",
    "prepaymentTime": "01:00:59Z",
  
    "paymentTerms": "Payment method is Debit",
    "paymentId":"123456",
    "incoterms": "EXW",
    "refNoOfCustomForm_1_9_etc": [{"id":"AG425876","DocumentType":"CustomImportForm"}],
    "freeTradeAgreement": {"id":"FTA","DocumentType":"FreeTradeAgreement","DocumentDescription":""},
    "refNoOfCustomForm_2": {"id":"","DocumentType":"k2"},
    "issuerDigitalSignature": "https://upload.wikimedia.org/wikipedia/commons/3/3a/Jon_Kirsch%27s_Signature.png",
    "supplierDetails": {
      "name": "Skill Quotient sdn.bhd.",
      "additionalAccountID":"",
      "additionalAccountName":"",
      "addressLine1": "Plaza Sentral",
      "addressLine2": "ABC",
      "addressLine3": "",
      "postCode": "25150",
      "city": "Kuantan",
      "state": "10",
      "country": "MYS",
      "registrationNo": "201601004396",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "",
      "tin": "C10974527020",
      "tourismTaxRegistrationNumber": "",
      "email": "umob@gmail.com",
      "website":"www.example.com",
      "contactNumber": "+60123456789",
      "type": "business",
      "msicCode": "00000",
      "partyIdentificationType": "registrationNo",
      "businessActivityDescription": "Telecommunication equipment",
      "authNoCertExporter": {"id":"","schemeAgencyName":"CertEx"}
    },
    "buyerDetails": {
      "name": "Danone Specialized Nutrition Malaysia Sdn. Bhd.",
      "addressLine1": "No 12-15",
      "addressLine2": "Jalan Selangor 1",
      "addressLine3": "Lorong 21",
      "postCode": "45700",
      "city": "Kuala Selangor",
      "state": "10",
      "country": "MYS",
      "registrationNo": "197701004797",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "sstRegistrationNumber": "NA",
      "tin": "C887089060",
      "email": "ps23@gmail.com",
      "website":"www.example.com",
      "contactNumber": "0123456789",
      "partyIdentificationType": "registrationNo",
      "type": "business"
    },
    "shippingDetails": {
      "name": "SQRaisul",
      "addressLine1": "No 12-15",
      "addressLine2": "Jalan Selangor 1",
      "addressLine3": "Lorong 21",
      "postCode": "45700",
      "city": "Kuala Selangor",
      "state": "10",
      "country": "MYS",
      "registrationNo": "201601004396",
      "mykadIdNo": "",
      "passportNumber": "",
      "armyNumber": "",
      "tin": "C1234567890",
      "type": "business",
      "shipmentId": "SQ007",
      "shipmentFreightAllowanceChargeIndicator": true,
      "shipmentAllowanceChargeAmount": 0,
      "shipmentAllowanceChargeReason": "Shipping"
    },
    "invoiceDetails": [
      {
        "productTariffCode": "9800.00.0010",
        "productDescription": "Umobile Router",
        "originCountry": "MYS",
        "quantity": 10,
        "measurement": "KGM",
        "classification": "036",
        "unitPrice": 100,
        "totalDiscountAmount": 100.00,
        "totalDiscountDetails": [{
          "discountAmount": 100.00,
          "discountRate": 0.10,
          "discountReason": "Sales"
        }],
        "subTotal": 1000.00,
        "lineTotalExcludingTax": 900,
        "totalFeeChargeAmount":0,
        "feeChargeDetails": [{
          "rate":0,
          "amount":0,
          "reason":"aasasasas"
        }],
        "taxAmount": 135.00,
        "taxAmountDetails":[{
          "taxType":"01",
          "amount":135.00,
          "rate":0.15,
          "taxScheme":"",
          "taxSchemeID":"",
          "taxSchemeAgencyID":"",
          "reason":"tev"
        }]
      }
    ]
  }
}