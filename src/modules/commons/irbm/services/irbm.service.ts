import { BadRequestException, HttpStatus, Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
import { IrbmUtility } from '../utility/irbm.utility';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InvoiceTransformer } from './json.transformer';
import InvoiceEntity from 'src/modules/commons/invoice/entities/invoice.entity';
import { HelperConfigService } from '../../shared/services/helper-config.service';
import { ErrorUtils } from '../../utils/error-utils';
import jsonminify = require('jsonminify');

@Injectable()
export class IrbmService {
  private sentPayloads = new Map<string, Date>();
  private readonly submitUrl: string;
  private readonly cancelOrRejectUrl: string;
  private readonly validateTaxPayerTinUrl: string;

  constructor(
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    private readonly transformerService: InvoiceTransformer,
    private readonly helperConfigService: HelperConfigService,
    private readonly irbmUtility: IrbmUtility
  ) {
    this.submitUrl = `https://${this.helperConfigService.irbmConfig.baseUrl}/api/v1.0/documentsubmissions`;
    this.cancelOrRejectUrl = `https://${this.helperConfigService.irbmConfig.baseUrl}/api/v1.0/documents`;
    this.validateTaxPayerTinUrl = `https://${this.helperConfigService.irbmConfig.baseUrl}/api/v1.0/taxpayer/validate`;
  }


  async fetchInvoiceAndSendToIRBM(eInvoiceNo) {
    let data = await this.fetchDataFromDatabase(eInvoiceNo);
    const payload = this.transformerService.transformToUblJson(data);
    return await this.sendInvoiceToIrbmAndValidate(payload);
  }

  stringifyInvoice(invoicePayload: any): string {
    const stringJson = JSON.stringify(invoicePayload, null, 2)

    return stringJson;
  }

  async sendInvoiceToIrbmAndValidate(invoice: any, onbehalfofTin?: any): Promise<any> {
    try {

      const jsonString = jsonminify(JSON.stringify(invoice))
      const base64Payload = Buffer.from(jsonString).toString('base64'); // Use Buffer to encode to base64
      const documentHash = crypto.createHash('sha256').update(jsonString).digest('hex');
      // console.log("-----------------")
      // console.log(jsonString)
      // console.log("-----------------")
      // console.log(base64Payload)
      // console.log("-----------------")
      const requestBody = {
        documents: [
          {
            format: 'JSON',
            documentHash: documentHash,
            codeNumber: (invoice.Invoice || []).map(inv => inv.ID[0]._).join(','),
            document: base64Payload,
          },
        ],
      };
      const response = await this.sendToIrbm(requestBody, onbehalfofTin);
      return response.data;
    } catch (error) {
      console.log(error.message);
      throw error;
    }

  }

  async fetchDataFromDatabase(eInvoiceNo: string): Promise<InvoiceEntity[]> {
    try {

      const invoice = await this.invoiceRepository.find({
        where: {
          eInvoiceNo: eInvoiceNo,
        },
        relations: {
          supplier: { msicCode: true },
          buyer: true,
          invoiceCurrencyCode: true,
          invoiceDetail: {
            // hsCode: true,
            // currency: true,
            classification: true,
            // taxType: true,
          },
          shippingDetails: true,
          // partyMsicCode: true,
          invoiceType: true,
          paymentMode: true,
          freqOfBilling: true,
          // taxType: true,
          classification: true,
          parentInvoice: { invoiceType: true },
        },
      });


      if (!invoice) {
        throw new Error(`Invoice with ID ${eInvoiceNo} not found`);
      }
      return invoice;



    } catch (error) {
      throw new Error(error.message);
    }
  }


  private getPayloadHash(payload: any): string {
    return JSON.stringify(payload); // Simple hash for example purposes, consider a real hash function for production
  }

  async getDetailsFromIrbm(uuid: string, onbehalfofTin: string): Promise<any> {
    return this.irbmUtility.request(
      'GET',
      `https://${this.helperConfigService.irbmConfig.baseUrl}/api/v1.0/documents/${uuid}/details`,
      undefined,
      { 'Content-Type': 'application/json', 'onbehalfofTin': onbehalfofTin }
    );
  }


  async sendToIrbm(body: any, onbehalfofTin: string): Promise<any> {
    // try {
    const payloadHash = this.getPayloadHash(body);
    const now = new Date();

    // Check if the payload was sent within the last 10 minutes
    if (this.sentPayloads.has(payloadHash)) {
      const lastSentTime = this.sentPayloads.get(payloadHash);
      const timeDiff = (now.getTime() - lastSentTime.getTime()) / 1000;

      if (timeDiff < 600) {
        const waitTime = 600 - timeDiff;
        throw new Error(`Request payload is identical to a previous payload sent in the last 10 Min. Try to submit payload after ${waitTime} seconds.`);
      }
    } else {
      this.sentPayloads.set(payloadHash, now);
    }
    const response = await this.irbmUtility.request(
      'POST',
      this.submitUrl,
      body,
      {
        'Content-Type': 'application/json',
        'onbehalfofTin': onbehalfofTin
      }
    );

    // Store the payload hash with the current timestamp
    return response;

    // } catch (error) {
    //   throw error;
    // }


  }

  async cancelReqToIRBM(body: any, uuid: string, onbehalfofTin: string): Promise<any> {
    const response = await this.irbmUtility.request(
      'PUT',
      this.cancelOrRejectUrl + `/state/${uuid}/state`,
      body,
      { 'Content-Type': 'application/json', 'onbehalfofTin': onbehalfofTin }
    );
    return response;
  }

  async validateTaxPayerTin(tin: string, idType: string, idValue: string, onbehalfofTin: string): Promise<any> {
    try {
      // * e2e Testing needs TIN validations to be bypassed
      if (tin === "e2e-TIN") return true
      const response = await this.irbmUtility.request(
        'GET',
        this.validateTaxPayerTinUrl + `/${tin}?idType=${idType}&idValue=${idValue}`,
        null,
        { 'Content-Type': 'application/json', 'onbehalfofTin': onbehalfofTin }
      );
      // console.log('********** IRBM TIN CHECK',this.validateTaxPayerTinUrl + `/${tin}?idType=${idType}&idValue=${idValue}`,response.status)
      if (response.status == HttpStatus.OK) {
        return true;
      }
      return false;
    } catch (error) {
      console.error('Error validating taxpayer TIN:', error?.status, error?.data);
      return false;
    }
  }


  async findTINFromInvoiceUUID(uuid: string): Promise<any> {
    return await this.invoiceRepository
      .createQueryBuilder("invoice")
      .leftJoin("invoice.department", "department")
      .addSelect("department.TIN", "department_TIN")
      .where("invoice.IrbmUIN = :uuid", { uuid })
      .select("department.TIN", "onbehalfofTin")
      .limit(1)
      .getRawOne();
  }
  async IRBMInvoiceStatus(uuid: string): Promise<any> {
    try {
      const { onbehalfofTin } = await this.findTINFromInvoiceUUID(uuid);
      if (!onbehalfofTin) throw Error('Department TIN not found');

      const response = await this.irbmUtility.request(
        'GET',
        `https://${this.helperConfigService.irbmConfig.baseUrl}/api/v1.0/documents/${uuid}/details`,
        null,
        { 'Content-Type': 'application/json', 'onbehalfofTin': onbehalfofTin }
      )
      if (response.status === 200) {
        return {
          statusCode: response.status,
          message: "Successfully fetch details of invoice.",
          data: response.data
        }
      } else {
        return {
          statusCode: response.status,
          message: "Successfully fetch details from IRBM of this invoice."
        }
      }
    } catch (error) {
      throw new BadRequestException(error.message);
    }

  }

  async submittoIRBM(UBL: any): Promise<any> {
    let tin: string;
    try {
      UBL?.Invoice[0]?.AccountingSupplierParty[0]?.Party[0].PartyIdentification?.forEach((partyIdentification: any) => {
        const schemeID = partyIdentification?.ID[0]?.schemeID?.toUpperCase();
        if (schemeID === 'TIN') {
          tin = partyIdentification?.ID[0]?._;
          return;
        }
      });

      if (!tin) {
        UBL?.Invoice[0]?.AccountingCustomerParty[0]?.Party[0].PartyIdentification?.forEach((partyIdentification: any) => {
          const schemeID = partyIdentification?.ID[0]?.schemeID?.toUpperCase();
          if (schemeID === 'TIN') {
            tin = partyIdentification?.ID[0]?._;
            return;
          }
        });
      }

      return await this.sendInvoiceToIrbmAndValidate(UBL, tin);
    } catch (error) {
      throw new BadRequestException(error.message);
    }

  }
}
