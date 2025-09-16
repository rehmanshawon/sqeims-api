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
    "originalInvRefNo": "e2e-UUID",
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
    "originalInvRefNo": "e2e-UUID",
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
    "originalInvRefNo": "e2e-UUID",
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
      "tin": "EI00000000010",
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
      "tin": "EI00000000010",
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
  })
}