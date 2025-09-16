import { randomInt } from "crypto";
import dayjs from "dayjs"

const date = dayjs().format('YYYY-MM-DD');
export const testDepartments = {
    "passed": {
        "id":3,
        "name": `Finance Department${date}-${randomInt(50000)}`,
        "email": `finance${date}-${randomInt(50000)}@company.com`,
        "companyCode": `FIN${date}-${randomInt(50000)}`,
        "phone": "+123456789",
        "TIN": `ABC${date}-${randomInt(50000)}9`,
        "sstRegNo": `SST-${date}-${randomInt(50000)}`,
        "ttRegNo": `TT-${date}-${randomInt(50000)}5`,
        "bankAccNo": `${date}-${randomInt(50000)}`,
        "website": "https://finance.company.com",
        "addressLine1": "Plaza Sentral",
        "addressLine2": "Suite 5A",
        "addressLine3": "Building 2",
        "postCode": `${date}-${randomInt(500)}`,
        "city": "Kuantan",
        "state": "Pahang",
        "country": "MYS",
        "issuerDigitalSignature": "base64encodedSignature",
        "status": true,
        "inbound":"test"
      },
      "create": {
        "name": `Finance Department${date}-${randomInt(50000)}`,
        "companyCode":`finance${date}-${randomInt(50000)}@company.com`,
        "email": `finance${date}-${randomInt(50000)}@company.com`,
        "phone": "+60123456709",
        "TIN": `ABC${date}-${randomInt(50000)}9`,
        "sstRegNo": `SST-${date}-${randomInt(50000)}`,
        "ttRegNo": `TT-${date}-${randomInt(50000)}5`,
        "bizRegNo": "BRN-12345",
        "miscCode": "MISC001",
        "bizActivityDes": "Financial Services",
        "bankAccNo": "1234567890-123",
        "website": "https://financecompany.com",
        "issuerDigitalSignature": "abc123signature",
        "status": true,
        "inbound": "active",
        "outbound": "inactive",
        "logs": "enabled",
        "processing": "automated",
        "backup": "enabled",
        "archive": "enabled",
        "outboundJson": "jsonEnabled",
        "outboundPdf": "pdfEnabled",
        "addressLine1": "123 Main St",
        "addressLine2": "Suite 200",
        "addressLine3": "Block A",
        "postCode": `${date}-${randomInt(50000)}`,
        "city": "Kuantan",
        "state": "Pahang",
        "country": "MYS"
      }
      
      
};