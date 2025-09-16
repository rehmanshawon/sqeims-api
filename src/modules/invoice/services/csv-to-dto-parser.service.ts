import { BadRequestException, Injectable } from "@nestjs/common";
import { ICsvToDtoParser } from "../abstracts/csv-to-dto-parser.service.abstract";
import { parse } from 'papaparse';
import { validateSync } from "class-validator";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { InvoiceDetailsDto } from "src/modules/commons/invoice/dto/invoice-details.dto";

@Injectable()
export class CsvToDtoParser implements ICsvToDtoParser {

  parseToCreateInvoiceDto(csvString: string): CreateInvoiceDto[] {
    try {
      const mappingConfig = require('../configs/csv-create-inv-mapping-config');

      const nonEmptyLines = csvString.split('\n').filter(line => line.trim() !== '');
      const cleanedCsvString = nonEmptyLines.join('\n');

      const parsedCsv = parse(cleanedCsvString, { header: true });

      this.validateCsv(parsedCsv, mappingConfig);

      const invoiceKey = mappingConfig.uniqueIdentifier;
      const invoiceMap = new Map<string, CreateInvoiceDto>();

      parsedCsv.data.forEach((row: any) => {
        if (!invoiceMap.has(invoiceKey)) {
          let invoiceDto = this.parseToDto<CreateInvoiceDto>(row, mappingConfig.invoice, CreateInvoiceDto);
          invoiceDto.invoiceDetails = new Array<InvoiceDetailsDto>();

          invoiceMap.set(invoiceKey, invoiceDto);
        }
        let invoiceDetailsDto = this.parseToDto<InvoiceDetailsDto>(row, mappingConfig.invoiceDetails, InvoiceDetailsDto);
        invoiceMap.get(invoiceKey).invoiceDetails.push(invoiceDetailsDto);
      });

      const invoices = Array.from(invoiceMap.values());

      invoices.map((invoice: CreateInvoiceDto) => {
        const validationErrors = validateSync(invoice);

        if (validationErrors.length > 0) {
          const errorMessages = this.flattenValidationErrors(validationErrors);
          throw new BadRequestException(errorMessages);
        }
      });

      return invoices;
    }
    catch (error) {
      throw (error);
    }
  }

  private flattenValidationErrors(errors: any[]): string[] {
    const errorMessages: string[] = [];

    errors.forEach((error) => {
      errorMessages.push(...Object.values(error.constraints as string || {}));

      if (error.children && error.children.length > 0) {
        errorMessages.push(...this.flattenValidationErrors(error.children));
      }
    });

    return errorMessages;
  }

  private parseToDto<T>(row: any, mappingConfig: any, dtoClass: new () => T): T {
    const dto = new dtoClass();

    for (const mapper of mappingConfig) {
      const csvValue = row[mapper.fieldName];
      const dtoField = mapper.fieldName == 'invClassification' ? 'classification' : mapper.fieldName;
      
      switch (mapper.type) {
        case 'string':
          dto[dtoField] = this.parseString(csvValue);
          break;
        case 'number':
          dto[dtoField] = this.parseNumber(csvValue);
          break;
        case 'date':
          dto[dtoField] = this.parseDate(csvValue);
          break;
        default:
          throw new BadRequestException("Unsupported data type.");
      }
    }
    return dto;
  }

  private parseString(value: string): string {
    return value != '' ? String(value) : '';
  }

  private parseNumber(value: string): number {
    return value != '' ? Number(value) : null;
  }

  private parseDate(value: string): Date {
    return value != '' ? new Date(value) : null;
  }

  private validateCsv(parsedCsv: any, mappingConfig: any) {
    if (!parsedCsv.meta.fields) {
      throw new BadRequestException('CSV file is empty or missing headers.');
    }
    if (parsedCsv.errors.length > 0) {
      const errorMessages: string[] = [];

      parsedCsv.errors.forEach((error) => {
        errorMessages.push(`Error at row: ${error.row}: ${error.message}`);
      });
      throw new BadRequestException(errorMessages);
    }

    const actualHeaders = parsedCsv.meta.fields;
    const expectedHeaders = mappingConfig.expectedHeaders;

    if (!this.headersMaintainOrder(expectedHeaders, actualHeaders)) {
      throw new BadRequestException('CSV headers do not maintain the defined ordering strictly.');
    }
  }

  private headersMaintainOrder(expected: string[], actual: string[]): boolean {
    return JSON.stringify(expected) === JSON.stringify(actual);
  }
}