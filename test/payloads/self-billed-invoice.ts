import { randomInt } from "crypto";
import dayjs from "dayjs"

const date = dayjs().format('YYYY-MM-DD');
export const testInvoices = {
    "passed": {
        "eInvoiceNo": `INV${date}-${randomInt(50000)}`,
        "eInvoiceDate": "2024-09-13",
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
            "tin": "EI00000000030",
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
            "tin": "C22476884000",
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
    }
}