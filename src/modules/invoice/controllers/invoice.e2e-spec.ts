import { INestApplication, HttpStatus } from "@nestjs/common";
import request from "supertest";
import { randomInt } from "crypto";
import dayjs from "dayjs"
import { setUpApp } from "../../utils/test.utils";
import { invoicePayload } from "../e2e/invoice.e2e-payload";
import path from 'path';
import { dynamicEInvoiceNoForExcelFile, prepareCSV } from "../e2e/e2e.util";

describe("InvoiceController (e2e)", () => {
  let app: INestApplication;
  let token: string;
  const date = dayjs().format('YYYY-MM-DD');
  const eInvoiceNo = `e2e-CI-V-${date}-${randomInt(500)}`
  const eInvoiceNoManual = `e2e-MI-V-${date}-${randomInt(500)}`
  const eInvoiceNoCSV = `e2e-CSV-${date}-${randomInt(500)}`
  const eInvoiceNoConsolidated = `e2e-CEI-V-${date}-${randomInt(500)}`
  const eInvoiceNoConsolidatedMulti = `e2e-CMLI-V-${date}-${randomInt(500)}`

  beforeAll(async () => {
    const setUp = await setUpApp();
    app = setUp.app;
    await app.init();

    // Obtain a valid token for the user
    const loginResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ emailOrPhone: 'ashraf@skillquotient.net', password: 'P@ssw0rd' });
    token = loginResponse.body.token.accessToken;
  });

  afterAll(async () => {
    await app.close();
  });

  it("Should create a new invoice", async () => {
    const response = await request(app.getHttpServer())
      .post('/invoice/test-invoice')
      .set('Authorization', `Bearer ${token}`)
      .send(invoicePayload.normalInvoice(eInvoiceNo))
      .expect(HttpStatus.CREATED);

    // Validate the response
    expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
    expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
  });

  it("Should create a new credit note", async () => {
    const response = await request(app.getHttpServer())
      .post('/invoice/test-invoice')
      .set('Authorization', `Bearer ${token}`)
      .send(invoicePayload.creditNote)
      .expect(HttpStatus.CREATED);

    // Validate the response
    expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
    expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
  });

  it("Should create a new debit note", async () => {
    const response = await request(app.getHttpServer())
      .post('/invoice/test-invoice')
      .set('Authorization', `Bearer ${token}`)
      .send(invoicePayload.debitNote)
      .expect(HttpStatus.CREATED);

    // Validate the response
    expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
    expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
  });

  it("Should create a new refund note", async () => {
    const response = await request(app.getHttpServer())
      .post('/invoice/test-invoice')
      .set('Authorization', `Bearer ${token}`)
      .send(invoicePayload.refundNote)
      .expect(HttpStatus.CREATED);

    // Validate the response
    expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
    expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
  });

  describe("Create invoice using excel file", () => {
    it("Should upload and process a valid Excel file", async () => {
      const filePath = path.join(__dirname, '../e2e/e2e-normal.xlsx');

      // * Dynamic eInvoiceNo for excel
      dynamicEInvoiceNoForExcelFile(filePath, eInvoiceNoManual)

      const response = await request(app.getHttpServer())
        .post('/invoice/excel')
        .set('Authorization', `Bearer ${token}`)
        .attach('file', filePath) // Attach the file
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'File uploaded and processed successfully');
    });
  })

  // describe("Create invoice using csv file", () => {
  //   it("Should upload and process a valid CSV file", async () => {
  //     const filePath = path.resolve('payloads', 'csv', 'CSV-Normal.csv');
  //     const outputPath = path.join(__dirname, '../e2e');

  //     // * Dynamic eInvoiceNo for csv
  //     prepareCSV(filePath, eInvoiceNoCSV, outputPath)

  //     const response = await request(app.getHttpServer())
  //       .post('/invoice/csv')
  //       .set('Authorization', `Bearer ${token}`)
  //       .attach('file', outputPath) // Attach the file
  //       .expect(HttpStatus.OK);


  //     // Validate the response
  //     expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
  //   });
  // })

  describe("Consolidated e-Invoice", () => {
    it("Should create a new consolidated e-Invoice with ONE line item", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/test-invoice')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.consolidatedInvoiceSingleLineItem(eInvoiceNoConsolidated))
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });

    it("Should create a new consolidated e-Invoice with Multiple line items", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/test-invoice')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.consolidatedInvoiceMultiLineItems(eInvoiceNoConsolidatedMulti))
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });
  })

  describe("Cancellation of e-Invoice", () => {
    it("Should cancel an e-Invoice", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/cancel')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.cancel(eInvoiceNo))
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'Successfully cancelled e-invoice.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });
  })

  describe("Self-billed-invoice e-Invoice", () => {
    it("Should create a new Self-billed-invoice", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/test-invoice')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.selfBilledInvoice)
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });

    it("Should create a new Self-billed-invoice credit note", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/test-invoice')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.selfBilledInvoiceCreditNote)
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });

    it("Should create a new Self-billed-invoice debit note", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/test-invoice')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.selfBilledInvoiceDebitNote)
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });

    it("Should create a new Self-billed-invoice refund note", async () => {
      const response = await request(app.getHttpServer())
        .post('/invoice/test-invoice')
        .set('Authorization', `Bearer ${token}`)
        .send(invoicePayload.selfBilledInvoiceRefundNote)
        .expect(HttpStatus.CREATED);

      // Validate the response
      expect(response.body).toHaveProperty('message', 'The invoice received successfully.');
      expect(response.body).toHaveProperty('statusCode', HttpStatus.OK);
    });
  })
});
