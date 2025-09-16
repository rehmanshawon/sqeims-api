import { randomInt } from "crypto";
import dayjs from "dayjs"

const date = dayjs().format('YYYY-MM-DD');
export const departmentPayload = {
    "update": {
        "name": `E2E${date}-${randomInt(50000)}`,
        "email": `e2e${date}-${randomInt(50)}@company.com`,
        "companyCode": `E2E${date}-${randomInt(50000)}`,
        "phone": "+123456789",
        "TIN": `e2e-TIN`,
        "sstRegNo": `SST-E2E-${date}-${randomInt(50000)}`,
        "ttRegNo": `TT-E2E-${date}-${randomInt(50000)}5`,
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
        "name": `E2E Department e${date}-${randomInt(50000)}`,
        "companyCode":`E2E${date}-${randomInt(50000)}`,
        "email": `e2e${date}-${randomInt(50000)}@company.com`,
        "phone": "+60123456709",
        "TIN": `e2e-TIN`,
        "sstRegNo": `SST-E2E${date}-${randomInt(50000)}`,
        "ttRegNo": `TT-E2E${date}-${randomInt(50000)}5`,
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
        "postCode": "123456",
        "city": "Kuantan",
        "state": "Pahang",
        "country": "MYS"
      }
};