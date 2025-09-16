import { randomInt } from "crypto";
import dayjs from "dayjs"

const date = dayjs().format('YYYY-MM-DD');
export const testInvoices = {
    "passed": {
        "eInvoiceNo": `V2-CI-V-${date}-${randomInt(500)}`,
        "companyCode": "A350",
        "billRefNumber": "A1234567778",
        "countryCode": "MYS",
        "eInvoiceDate": date,
        "eInvoiceTime": "12:30:00Z",
        "totalExcludingTax": 51554.97,
        "totalIncludingTax": 54648.27,
        "totalPayableAmount": 54648.27,
        "roundingAmount": 0,
        "totalAdditionalDiscountAmount": 0,
        "invoiceVersion": "1",
        "invoicePurpose": "for sales purpose only",
        "invoiceCurrencyCode": "MYR",
        "invoiceType": "01",
        "billingStartDate": "2024-06-01",
        "billingEndDate": "2024-06-29",
        "exchangeRate": "1.0",
        "amountExemptedTax": 0,
        "detailsOfTaxExemtion": "Sales",
        "paymentMode": "05",
        "paymentTerms": "Payment method is Debit",
        "referenceNoOfCustom": "AG425876",
        "feeChargeDetails": [
            {
                "amount": 0,
                "reason": ""
            }
        ],
        "totalAdditionalDiscountDetails": [
            {
                "additionalDiscountAmount": 0,
                "additionalDiscountReason": ""
            }
        ],
        "issuerDigitalSignature": "https://upload.wikimedia.org/wikipedia/commons/3/3a/Jon_Kirsch%27s_Signature.png",
        "supplierDetails": {
            "name": "Aman Pandey",
            "addressLine1": "Plaza Sentral",
            "addressLine2": "Level 08",
            "addressLine3": "Building 1",
            "city": "Kuantan",
            "postCode": "25150",
            "state": "14",
            "country": "MYS",
            "registrationNo": "201601004396",
            "mykadIdNo": "S88448484",
            "passportNumber": "",
            "armyNumber": "",
            // "tin": "C887089060",
            // "tin": "C22476884000",EI00000000030
            "tin": "C887089060",
            "sstRegistrationNumber": "SST98273927",
            "tourismTaxRegistrationNumber": "",
            "email": "umob@gmail.com",
            "website": "www.umobile.com",
            "contactNumber": "+60123456789",
            "bankAccountNumber": "325243645",
            "resource": "TestResource",
            "partyIdentificationType": "registrationNo",
            "msicCode": "47413",
            "businessActivityDescription": "Telecommunication equipment"
        },
        "buyerDetails": {
            "name": "Aman SDN BHD",
            "addressLine1": "No 12-15",
            "addressLine2": "Jalan Selangor 1",
            "addressLine3": "Lorong 21",
            "city": "Kuala Selangor",
            "postCode": "45700",
            "state": "14",
            "country": "MYS",
            "registrationNo": "197701004770",
            "mykadIdNo": "020202017653",
            "passportNumber": "",
            "armyNumber": "",
            "sstRegistrationNumber": "NA",
            // "tin": "C22476884000",
            // "tin": "C887089060",C24350227030,C10974527020
            "tin": "C22476884000",
            "email": "ps23@gmail.com",
            "website": "www.ps.com",
            "contactNumber": "0123456789",
            "bankAccountNumber": "234556",
            "resource": "Test Resource",
            "partyIdentificationType": "registrationNo"
        },
        "invoiceDetails": [
            {
                "productTariffCode": "",
                "productDescription": " Claim for Milestone No. 4 total of 15% ",
                "quantity": 1,
                "classification": "022",
                "unitPrice": 51554.97,
                "discountRate": 0,
                "totalDiscountAmount": 0,
                "totalFeeChargeAmount": 0,
                "taxAmount": 3093.30,
                "detailsOfTaxExemtion": "",
                "subTotal": 51554.97,
                "lineTotalExcludingTax":51554.97,
                "originCountry":"MYS",
                "feeChargeDetails": [
                    {
                        "amount": 0,
                        "rate": 0,
                        "reason": "aasasasas"
                    }
                ],
                "totalDiscountDetails": [
                    {
                        "discountAmount": 0,
                        "discountRate": 0,
                        "discountReason": ""
                    }
                ],
                "taxAmountDetails": [
                    {
                        "taxType": "01",
                        "amount": 3093.30,
                        "rate": 0.6,
                        "reason": "aasasasas"
                    }
                ]
            }
        ]
    }
}