import { BadRequestException, HttpException, HttpStatus, Inject, Injectable, Optional } from "@nestjs/common";
import { Workbook, Worksheet, ValueType } from "exceljs";
import dayjs from "dayjs";
import { invoiceTransformer } from "src/common/transformers/invoice.transformer";
import path from "path";
import { Builder, parseStringPromise } from 'xml2js';
import { BuyerDto } from "src/modules/commons/invoice/dto/buyer.dto";
import { InvoiceDetailsDto } from "src/modules/commons/invoice/dto/invoice-details.dto";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { ShippingDto } from "src/modules/commons/invoice/dto/shipping.dto";
import { SupplierDto } from "src/modules/commons/invoice/dto/supplier.dto";
import { FreeTradeAgreementDto, RefNoOfCustomForm1To9Dto, RefNoOfCustomForm2Dto } from "src/modules/commons/invoice/dto/invoice-additional.dto";
import { EInvoiceStatus } from "../constants/e-invoice-status";
import { PartyIdentificationType } from "src/common/constants/party-type";
import { ErrorUtils } from "src/modules/commons/utils/error-utils";
import { DataSource, Repository } from "typeorm";
import { InvoiceType } from "src/modules/commons/invoice/constants/invoice-type";
import { AuditTrailService } from "../../audit/services/audit.service";
import { InvoiceExtraFieldsDto } from "../dto/invoice-extra-fields.dto";
import { ActionType } from "../../audit/constants/action-type";
import { Readable } from "stream";
import { validate, ValidationError } from "class-validator";
import { InvoiceService } from "./invoice.service";
import { ValidationException } from "../../../../common/exceptions/validation.exception";
import { DepartmentService } from "../../department/services/department.service";
import { CommonUtility } from "../utils/common.utility";
import { Source } from "../entities/enum/source.enum";
import { AzureStorageService } from '../../../azure_blob/azure-storage.service'; // Import the service
import * as fs from 'fs';
import { StorageService } from "src/modules/storage_adapter/storage.interface";
import { HelperConfigService } from "../../shared/services/helper-config.service";
import { parse } from '@fast-csv/parse';
import { IValidationException } from "src/common/exceptions/IValidation.exception";
import { LoggerService } from "../../../../shared/services/logger.service";

export class InvoiceJobData {
    eInvoiceNo: string;
    year: number;
    companyCode: string;
    completed: boolean;
    validationStatus?: string;
    response?: any;
}

export class JobData {
    content: Buffer;
    invoices: Map<string, InvoiceJobData>;
    uniqueKeys?: string[];
    client: string;
    fileName: string;
    logs: string;
    jobId: string;
    inboundPath: string;
    outboundPath: string;
    logsPath: string;
    processingPath: string;
    backupPath: string;
    archivePath: string;
    clientOutbound: string;
    clientOutboundPdf: string;
    clientOutboundJson: string;
    time: number;
    originalPayloadMapper: Record<string, any>;
    interface: Source;
    department: any;
}
export const stringToEnumValue = <
    T extends { [key: string]: string },
    K extends keyof T & string
>(
    enumObject: T,
    value: any
): T[K] => {
    if (Object.values(enumObject).includes(value)) {
        return (value as unknown) as T[K];
    } else {
        return value
    }
};


@Injectable()
export class FileParserService {

    constructor(
        @Inject("STORAGE_SERVICE") private readonly storageService: StorageService,
        private readonly dataSource: DataSource,
        private readonly auditTrailService: AuditTrailService,
        private readonly invoiceService: InvoiceService,
        private readonly departmentService: DepartmentService,
        private readonly helperConfigService: HelperConfigService,
        private readonly loggerService: LoggerService
        // @Optional() private readonly azureStorageService?: AzureStorageService, // Inject the service
    ) {

    }
    async parseFile(jobData: JobData) {
        // console.log("************* Call parseFile")
        let transformed: CreateInvoiceDto[];
        if (this.isExcelFile(jobData.fileName)) {
            transformed = await this.parseExcel(jobData);
        } else if (this.isCSVFile(jobData.fileName)) {
            transformed = await this.parseCsv(jobData);
        } else if (this.isXMLFile(jobData.fileName)) {
            transformed = await this.parseXml(jobData);
        } else {
            throw new BadRequestException('Unsupported file format');
        }
        return transformed;
    }

    // handle error from sftp
    // async handleERROR(dto, err, path) {
    //     console.log("------------------")
    //     // console.log(err)
    //     // console.log("------------------")
    //     try {
    //         let exception = await this.auditTrailService.handleValidationExceptionsExcel(
    //             err,
    //             {
    //                 body: dto,
    //                 url: path,
    //                 method: 'POST',
    //                 headers: {
    //                     'content-type': 'sftp'
    //                 }
    //             },
    //         );

    //         // console.log("------------------")
    //         // console.log(exception)
    //         // console.log("------------------")

    //         const errorMsg =
    //             exception instanceof HttpException
    //                 ? exception.getResponse()
    //                 : "Internal server error!";

    //         const status =
    //             exception instanceof HttpException
    //                 ? exception.getStatus()
    //                 : HttpStatus.INTERNAL_SERVER_ERROR;

    //         let message =
    //             typeof errorMsg === "object" &&
    //                 errorMsg !== null &&
    //                 errorMsg.hasOwnProperty("message")
    //                 ? errorMsg["message"]
    //                 : errorMsg;

    //         const statusCode = status || HttpStatus.INTERNAL_SERVER_ERROR;
    //         const finalERROR = ('validationErrors' in exception ? exception.validationErrors : (exception ? exception : message))

    //         const error: any = {
    //             statusCode,
    //             timestamp: new Date().toISOString(),
    //             path: path,
    //             message: finalERROR
    //         };


    //         const request = {
    //             body: dto,
    //             url: path,
    //             method: 'POST',
    //             headers: {
    //                 'content-type': 'sftp'
    //             }
    //         }

    //         await this.auditTrailService.saveFailedResponseLogInAuditTable(request, error, ActionType.MODIFY, finalERROR)
    //     }
    //     catch (error) {
    //         console.error("-----------------------Exception SFTP----------------------");
    //         console.log(error);
    //         console.error("----------------- End of Exception SFTP-----------------");
    //     }

    // }

    async handleERROR(dto, err, eInvNo, source: Source = Source.API) {
        const so = await this.getEnumKeyByValue(Source, source);
        console.log("==============handleERROR==============");
        // console.log(dto)
        // console.log('----------------')
        console.error("ERROR in eInvoiceNo :: " + eInvNo)
        console.log(err)
        console.log(err.validationErrors)
        console.log("==============handleERROR==============");
        try {
            let exception = await this.auditTrailService.handleValidationExceptions(
                err,
                {
                    body: dto,
                    url: '/invoice',
                    method: 'POST',
                    headers: {
                        'content-type': so
                    }
                },
            );

            const errorMsg =
                exception instanceof HttpException
                    ? exception.getResponse()
                    : "Internal server error!";

            const status =
                exception instanceof HttpException
                    ? exception.getStatus()
                    : HttpStatus.INTERNAL_SERVER_ERROR;

            let message =
                typeof errorMsg === "object" &&
                    errorMsg !== null &&
                    errorMsg.hasOwnProperty("message")
                    ? errorMsg["message"]
                    : errorMsg;

            const statusCode = status || HttpStatus.INTERNAL_SERVER_ERROR;
            const finalERROR = (exception instanceof IValidationException ? exception.validationErrors : message)

            const error: any = {
                statusCode,
                timestamp: new Date().toISOString(),
                path: '/invoice',
                message:
                    statusCode === HttpStatus.INTERNAL_SERVER_ERROR
                        ? "Internal server error!"
                        : message,
            };

            const request = {
                body: dto,
                url: '/invoice',
                method: 'POST',
                headers: {
                    'content-type': so
                }
            }

            await this.auditTrailService.saveFailedResponseLogInAuditTable(request, error, ActionType.MODIFY, err.validationErrors)
        } catch (error) {
            console.log("************************")
            console.log(error)
            console.log("************************")
        }


    }

    async getEnumKeyByValue<T>(enumObj: T, value: string): Promise<keyof T> {
        return (Object.keys(enumObj) as Array<keyof T>).find(
            (key) => enumObj[key] === value
        );
    }

    isExcelFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext === '.xlsx' || ext === '.xls';
    }

    async ExcelDateToJSDate(serial) {

        let newSerial = serial ? new Date(serial) : null;
        if (newSerial instanceof Date) {
            let mnth = ("0" + (newSerial.getMonth() + 1)).slice(-2),
                day = ("0" + newSerial.getDate()).slice(-2);
            return [newSerial.getFullYear(), mnth, day].join("-");
        } else {
            var utc_days = Math.floor(Number(serial) - 25569);
            var utc_value = utc_days * 86400;
            var date_info = new Date(utc_value * 1000);
            return [date_info.getFullYear(), date_info.getMonth() + 1, date_info.getDate()].join("-");
        }

    }


    syncExcelDateToJSDate(serial) {

        let newSerial = serial ? new Date(serial) : null;
        if (newSerial instanceof Date) {
            let mnth = ("0" + (newSerial.getMonth() + 1)).slice(-2),
                day = ("0" + newSerial.getDate()).slice(-2);
            return [newSerial.getFullYear(), mnth, day].join("-");
        } else {
            var utc_days = Math.floor(Number(serial) - 25569);
            var utc_value = utc_days * 86400;
            var date_info = new Date(utc_value * 1000);
            return [date_info.getFullYear(), date_info.getMonth() + 1, date_info.getDate()].join("-");
        }

    }


    isXMLFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext === '.xml';
    }

    isCSVFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext === '.csv';
    }
    isExcelOrCSVFile(filePath: string): boolean {
        return this.isExcelFile(filePath) || this.isCSVFile(filePath);
    }
    addLog(content: string, data: any, jobData: JobData) {
        jobData.logs = jobData.logs + '\n' + `[${dayjs().format('DD-MM-YYYY HH:mm:ss')}][JOB::${jobData.jobId}]:: ${content} ${JSON.stringify(data)}`;
    }
    async parseCsv(jobData: JobData): Promise<CreateInvoiceDto[]> {
        const workbook = new Workbook();
        const worksheet = workbook.addWorksheet('Sheet1');
        const records = [];
        jobData.content
            .toString('utf-8')
            .split(/\r?\n/)
            .forEach((line) => {
                if (line.trim() !== '') {
                    records.push(line.split(','));
                }
            });

        records.forEach((record) => {
            worksheet.addRow(record);
        });
        return this.parseWorkSheet(workbook, worksheet, jobData);
    }

    async convertToHHMMSSZ(datetime: any): Promise<string> {
        // Helper function to pad single digit numbers with leading zero
        const pad = (n: number) => n.toString().padStart(2, '0');

        // Check if the input is a Date object or a valid date string
        let date;
        if (datetime instanceof Date) {
            date = new Date(datetime);
        } else if (!isNaN(Date.parse(datetime))) {
            date = new Date(Date.parse(datetime));
        } else {
            throw new Error("Invalid datetime format");
        }

        // Get hours, minutes, and seconds in UTC
        const hours = pad(date.getUTCHours());
        const minutes = pad(date.getUTCMinutes());
        const seconds = pad(date.getUTCSeconds());

        // Return the formatted time string in HH:MM:SSZ format
        return `${hours}:${minutes}:${seconds}Z`;
    }


    async parseExcel(jobData: JobData): Promise<CreateInvoiceDto[]> {

        // console.log("************* Call parseExcel")
        const workbook = new Workbook();
        await workbook.xlsx.load(jobData.content);
        const worksheet = workbook.worksheets[0];
        return this.parseWorkSheet(workbook, worksheet, jobData);
    }

    async isCamelCase(key: string): Promise<boolean> {
        // Split the key by dots and check each part for camelCase
        const parts = key.split('.');
        return parts.every(part => /^[a-z][a-zA-Z0-9_]*$/.test(part));
    }


    async parseXml(jobData: JobData): Promise<CreateInvoiceDto[]> {
        const xmlContent = jobData.content.toString('utf-8');
        const jsonData = await parseStringPromise(xmlContent, { explicitArray: false });
        return await this.parseXmlSheet(jsonData, jobData);
    }


    async parseXmlBuyerDetails(jsonData: any, mapping, department): Promise<BuyerDto> {
        const data: BuyerDto = new BuyerDto();

        data.name = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.name']) || department.name || "";
        data.tin = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.tin']) || department.TIN || "";
        data.registrationNo = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.registrationNo']) || department.bizRegNo || "";
        data.sstRegistrationNumber = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.sstRegistrationNumber']) || department.sstRegNo || "";
        data.addressLine1 = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.addressLine1']) || department.addressLine1 || "";
        data.city = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.city']) || department.city.cityCode || "";
        // data.state = (isNaN(Number(CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.state']))) || CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.state']) == '' || Number(CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.state'])) > 17) ? '17' : CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.state']);
        data.state = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.state']) || department.state.stateCode || "";
        data.country = (CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.country'])) || department.country.countryCode || "MYS";
        data.contactNumber = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.contactNumber']) || department.phone || "";
        data.partyIdentificationType = PartyIdentificationType.BUSINESS;
        data.postCode = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.postCode']) || department.postCode || "";
        data.email = CommonUtility.getLeafPathValue(jsonData, mapping.payload['buyerDetails.email']) || department.email || "";

        return data;
    }

    async parseXmlSupplierDetails(jsonData: any, mapping): Promise<SupplierDto> {
        const data: SupplierDto = new SupplierDto();

        data.name = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.name']) || "";
        data.addressLine1 = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.addressLine1']) || "";
        data.tin = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.tin']) || "EI00000000010" || "";
        data.registrationNo = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.registrationNo']) || "EI00000000030";
        data.msicCode = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.msicCode']) || "00000";
        data.businessActivityDescription = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.businessActivityDescription']) || "Not Applicable";
        data.city = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.city']) || "";
        data.postCode = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.postCode']) || "47500";
        data.state = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.state']) || "17";
        data.contactNumber = CommonUtility.getLeafPathValue(jsonData, mapping.payload['supplierDetails.contactNumber']) || "NA";
        data.country = "MYS";
        data.partyIdentificationType = PartyIdentificationType.BUSINESS;


        return data;
    }

    async parseXmlInvoiceData(jsonData: any, mapping): Promise<InvoiceDetailsDto[]> {
        const invoiceData: InvoiceDetailsDto[] = [];

        let invoiceDetailsData = CommonUtility.getLeafPathValue(jsonData, mapping.payload['invoiceDetails']);
        invoiceDetailsData = Array.isArray(invoiceDetailsData) ? invoiceDetailsData : [invoiceDetailsData];


        for (const item of invoiceDetailsData) {
            const data: InvoiceDetailsDto = new InvoiceDetailsDto();

            const invoiceTaxData = [];
            const invoiceTaxObject: any = {};
            data.classification = jsonData?.Description === "AP INVOICE" ? "035" : '022';
            data.productDescription = CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.productDescription']);
            data.unitPrice = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.unitPrice']))) || 0;
            data.quantity = 1;
            data.taxAmount = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.taxAmount']))) || 0;
            invoiceTaxObject.taxType = data.taxAmount ? '02' : '06';
            // (item?.TaxCode == 'SVC' || item?.TaxCode == 'SVCLOW') ? '02' : '06';
            // (('TaxCode' in item) && item.TaxCode.includes("SVC")) ? '02' : '06';
            invoiceTaxObject.amount = Math.abs(Number(data.taxAmount));
            invoiceTaxObject.rate = data.taxAmount ? 6 : 0;
            //(item?.TaxCode == 'SVC' || item?.TaxCode == 'SVCLOW') ? 6 : 0;
            // (('TaxCode' in item) && item.TaxCode.includes("SVC")) ? 6 : 0;
            invoiceTaxData.push(invoiceTaxObject);
            data.subTotal = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.subTotal']))) || 0;
            data.lineTotalExcludingTax = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.lineTotalExcludingTax']))) || 0;
            data.taxAmountDetails = invoiceTaxData;

            invoiceData.push(data);

        }

        return invoiceData;
    }

    async parseXmlExtraFields(jsonData: any, mapping): Promise<InvoiceExtraFieldsDto> {
        const data: InvoiceExtraFieldsDto = new InvoiceExtraFieldsDto();

        data.customerId = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.customerId']) || ""; //CUSTOMER ID
        data.declaration = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.declaration']) || ""; //DECLARATION
        data.invoiceDueDate = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.invoiceDueDate']) ? dayjs(CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.invoiceDueDate'])).format("DD MMM YYYY",) : "N/A"; //DUE DATE
        data.goodsDescription = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.goodsDescription']) || ""; //GOODS DESCRIPTION
        data.actualWeight = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.actualWeight']) || ""; //WEIGHT
        data.actualVolume = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.actualVolume']) || ""; //VOLUME
        data.unitOfVolume = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.unitOfVolume']) || ""; //VOLUME
        data.totalPackageCount = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.totalPackageCount']) || ""; //PACKAGES
        data.packageType = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.packageType']) || "";  //PACKAGES
        data.voyage = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.voyage']) || "";  // VESSEL / VOYAGE / IMO(LLOYDS)
        data.masterBills = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.masterBills']) || ""; //OCEAN BILL OF LADING
        data.jobHouseBill = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.jobHouseBill']) || ""; //HOUSE BILL OF LADING
        data.customerPort = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.customerPort']) || ""; //GOODS DELIVERED TO
        data.shipmentDestinationPortCode = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.shipmentDestinationPortCode']) || ""; //DESTINATION
        data.shipmentDestinationPortName = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.shipmentDestinationPortName']) || ""; //DESTINATION
        data.estimatedVoyageArrival = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.estimatedVoyageArrival']) ? dayjs(CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.estimatedVoyageArrival'])).format("DD MMM YYYY",) : "N/A"; //ETA
        data.shipmentOriginPortCode = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.shipmentOriginPortCode']) || ""; //ORIGIN
        data.shipmentOriginPortName = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.shipmentOriginPortName']) || ""; //ORIGIN
        data.operator = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.operator']) || {}; //BROKERAGE DETAILS
        data.estimatedVoyageDepartureTime = CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.estimatedVoyageDepartureTime']) ? dayjs(CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.estimatedVoyageDepartureTime'])).format("DD MMM YYYY",) : "N/A"; //ETD
        data.terms = dayjs(CommonUtility.getLeafPathValue(jsonData, mapping.payload['extraFields.invoiceDueDate'])).diff(dayjs(CommonUtility.getLeafPathValue(jsonData, mapping.payload['eInvoiceTime'])), 'day'); //TERMS

        return data;
    }

    async parseXmlShippingDetails(jsonData: any, mapping): Promise<ShippingDto> {
        const data: ShippingDto = new ShippingDto();
        data.name = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.name']) || "";
        data.addressLine1 = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.addressLine1']) || "";
        data.addressLine2 = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.addressLine2']) || "";
        data.addressLine3 = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.addressLine3']) || "";
        data.postCode = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.postCode']) || "";
        data.city = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.city']) || "";
        data.state = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.state']) || "";
        data.country = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.country']) || "";
        data.registrationNo = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.registrationNo']) || "";
        data.mykadIdNo = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.mykadIdNo']) || "";
        data.passportNumber = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.passportNumber']) || "";
        data.armyNumber = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.armyNumber']) || "";
        data.tin = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.tin']) || "";
        data.partyIdentificationType = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.partyIdentificationType']) || "";
        data.shipmentId = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.shipmentId']) || "";
        data.shipmentFreightAllowanceChargeIndicator = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.shipmentFreightAllowanceChargeIndicator']) || 0;
        data.shipmentAllowanceChargeAmount = Number(CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.shipmentAllowanceChargeAmount'])) || 0;
        data.shipmentAllowanceChargeReason = CommonUtility.getLeafPathValue(jsonData, mapping.payload['shippingDetails.shipmentAllowanceChargeReason']) || "";

        return data;
    }

    checkArray(data: any): any[] {
        return Array.isArray(data) ? data : [data]
    }

    async parseXmlSheet(jsonData: any, jobData: JobData): Promise<CreateInvoiceDto[]> {
        const transformedDatas: CreateInvoiceDto[] = [];
        let invoiceData: any;
        let extractInvoiceDataFromClient: any;
        let mapping: any;

        mapping = jobData?.originalPayloadMapper;
        if (!mapping) {

            // Read the mapper file
            const productXmlPayloadMapperData = fs.readFileSync('sqeims-api/payloads/dynamic-field-mapping/xml.json', 'utf8');
            // Parse the mapper JSON data
            mapping = JSON.parse(productXmlPayloadMapperData);
        }

        if (CommonUtility.getLeafPathValue(jsonData, mapping['root'])) {
            extractInvoiceDataFromClient = CommonUtility.getLeafPathValue(jsonData, mapping['root']);
        } else {
            return transformedDatas;
        }

        // check to convert data into array 
        if (Array.isArray(extractInvoiceDataFromClient)) {
            invoiceData = extractInvoiceDataFromClient;
        } else {
            invoiceData = [extractInvoiceDataFromClient];
        }

        // Filter out items with Category "DBT" for client geodis
        invoiceData = invoiceData?.filter(item => item?.Category !== "DBT");

        // Filter out data for self billing for malaysian vendor invoice
        invoiceData = invoiceData?.filter(item => item?.AXIdentifier?.Vendor?.Country !== "Malaysia");

        for (let index = 0; index < invoiceData?.length; index++) {
            let item = invoiceData[index];
            const dto: CreateInvoiceDto = new CreateInvoiceDto();
            try {

                dto.eInvoiceNo = CommonUtility.getLeafPathValue(item, mapping.payload['eInvoiceNo']);
                dto.invoiceVersion = "1.1";
                dto.invoicePurpose = "";
                dto.invoiceType = (CommonUtility.getLeafPathValue(item, mapping.payload['invoiceType']) === 'CRD' && CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.productDescription']) === "AP INVOICE") ? InvoiceType.SElFBILLEDCREDITNOTE :
                    (CommonUtility.getLeafPathValue(item, mapping.payload['invoiceType']) === 'INV' && CommonUtility.getLeafPathValue(item, mapping.payload['invoiceDetails.productDescription']) === "AP INVOICE") ? InvoiceType.SElFBILLEDINVOICE : CommonUtility.getLeafPathValue(item, mapping.payload['invoiceType']) == 'CRD' ? InvoiceType.CREDITNOTE : InvoiceType.INVOICE;
                dto.originalInvRefNo = CommonUtility.getLeafPathValue(item, mapping.payload['invoiceType']) == 'CRD' ? "NA" : "";
                dto.eInvoiceDate = CommonUtility.getLeafPathValue(item, mapping.payload['eInvoiceDate']);
                dto.eInvoiceTime = await this.convertToHHMMSSZ(CommonUtility.getLeafPathValue(item, mapping.payload['eInvoiceTime']));
                dto.invoiceCurrencyCode = CommonUtility.getLeafPathValue(item, mapping.payload['invoiceCurrencyCode']);
                dto.exchangeRate = "" + Number(CommonUtility.getLeafPathValue(item, mapping.payload['exchangeRate'])) / 100 || "0.000";
                dto.roundingAmount = 0;
                dto.issuerDigitalSignature = "";
                dto.totalExcludingTax = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['totalExcludingTax']))) || 0;
                dto.totalIncludingTax = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['totalIncludingTax']))) || 0;
                dto.totalPayableAmount = Math.abs(Number(CommonUtility.getLeafPathValue(item, mapping.payload['totalPayableAmount']))) || 0;
                dto.invoiceDetails = await this.parseXmlInvoiceData(item, mapping);
                dto.supplierDetails = await this.parseXmlSupplierDetails(item, mapping);
                dto.buyerDetails = await this.parseXmlBuyerDetails(item, mapping, jobData?.department);
                dto.extraFields = await this.parseXmlExtraFields(item, mapping);
                dto.shippingDetails = await this.parseXmlShippingDetails(item, mapping);

                dto.companyCode = jobData?.department?.companyCode;

                let year = dayjs(dto.eInvoiceDate, 'DD/MM/YYYY HH:mm:ss').year();
                if (isNaN(year)) {
                    year = dayjs(dto.eInvoiceDate, 'YYYY-MM-DD').year();
                }

                if (dto.eInvoiceNo && dto.invoiceType && year && dto.companyCode) {
                    if (!jobData.invoices.has(dto.eInvoiceNo)) {
                        jobData.invoices.set(dto.eInvoiceNo, {
                            eInvoiceNo: dto.eInvoiceNo,
                            year,
                            completed: false,
                            companyCode: dto.companyCode
                        })
                        this.addLog(`Envoice info `, { eInvoiceNo: dto.eInvoiceNo, year, invoiceType: dto.invoiceType, companyCode: dto.companyCode }, jobData);
                    }
                } else {
                    this.addLog(`invoice info for not being parsed `, { eInvoiceNo: dto.eInvoiceNo, year, invoiceType: dto.invoiceType, companyCode: dto.companyCode }, jobData);
                }

                transformedDatas.push(dto);

            } catch (error) {
                console.log(dto.eInvoiceNo, "error", error);
            }


        }

        return transformedDatas;

    }

    async containsNonCamelCaseKeys(obj: any): Promise<boolean> {

        for (const key in obj) {
            if (Object.prototype.hasOwnProperty.call(obj, key)) {
                // If the key is not in camel case, return true
                if (key.trim() != '') {
                    const isCamelCase = await this.isCamelCase(key);
                    if (!isCamelCase && !key.includes("lineTotalExcludingTax")) {
                        console.log(`Key not in camel case: ${key}`);
                        return true;
                    }

                    // If the value is an object, recursively check its keys
                    if (typeof obj[key] === 'object' && obj[key] !== null) {
                        const containsNonCamelCase = await this.containsNonCamelCaseKeys(obj[key]);
                        if (containsNonCamelCase) {
                            return true;
                        }
                    }
                }
            }
        }
        return false;
    }

    async parseWorkSheet(workbook: any, worksheet: Worksheet, jobData: JobData): Promise<CreateInvoiceDto[]> {
        const sheetData = [];
        const keyData = {};

        if (worksheet) {
            worksheet.eachRow((row, rowNumber) => {
                const rowData = {};

                if (rowNumber === 1) {
                    row.eachCell((cell, colNumber) => {
                        keyData[colNumber] = cell.value;
                        keyData[colNumber] = keyData[colNumber].trim();
                    });
                } else {
                    row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                        if ([2, 3, 4, 0].includes(cell.type)) {
                            rowData[keyData[colNumber]] = cell.value;
                        } else if (cell.type === 6) {
                            rowData[keyData[colNumber]] = cell.result;
                        } else if (cell.type === 5) {
                            rowData[keyData[colNumber]] = cell.text;
                        }
                    });

                    const invoiceType = rowData['invoiceType'];
                    const eInvoiceNo = rowData['eInvoiceNo'];
                    let year = dayjs(rowData['eInvoiceDate'], 'DD/MM/YYYY HH:mm:ss').year();
                    if (isNaN(year)) {
                        const eDate = this.syncExcelDateToJSDate(rowData['eInvoiceDate']);
                        year = dayjs(eDate).year();
                    }

                    const companyCode = rowData['companyCode'];
                    if (eInvoiceNo && invoiceType && year && companyCode) {
                        if (!jobData.invoices.has(eInvoiceNo)) {
                            jobData.invoices.set(eInvoiceNo, {
                                eInvoiceNo,
                                year,
                                companyCode,
                                completed: false
                            })
                            this.addLog(`Invoice info `, { eInvoiceNo, year, invoiceType, companyCode }, jobData);
                        }
                        sheetData.push(rowData);
                    } else {
                        this.addLog(`Invoice info for not being parsed `, { eInvoiceNo, year, invoiceType, companyCode }, jobData);
                    }
                }
            });
        }
        // console.log("--------sheetData Start-----------")
        // console.log(sheetData)
        // console.log("---------sheetData END----------")
        const groupedByInvoiceNo = sheetData?.reduce((acc, item) => {
            if (item.eInvoiceNo !== null) {
                const existingGroup = acc[item.eInvoiceNo];
                if (existingGroup) {
                    existingGroup.push(item);
                } else {
                    acc[item.eInvoiceNo] = [item];
                }
            }
            return acc;
        }, {});

        // console.log("---------groupedByInvoiceNo Start----------")
        // console.log(groupedByInvoiceNo)
        // console.log("-----------groupedByInvoiceNo END--------")

        const allInvoice = Object.values(groupedByInvoiceNo);

        const invoices: CreateInvoiceDto[] = [];
        const emptyInvoice: CreateInvoiceDto[] = [];
        const wrongHeaderInvoices: CreateInvoiceDto[] = [];

        // console.log("---------groupedByInvoiceNo result Start----------")
        // console.log(allInvoice)
        // console.log("-----------groupedByInvoiceNo result END--------")

        // for (let i = 0; i < .length; i++) {

        //     // console.log("---------result[i] Start----------", i)
        //     // console.log("result", result[i])
        //     // console.log("-----------result[i] END--------")
        //     const hasNonCamelCase = await this.containsNonCamelCaseKeys(result[i][0]);
        //     if (hasNonCamelCase) {
        //         wrongHeaderInvoices.push(await this.convertInvoice(result[i], jobData))
        //     }

        //     invoices.push(await this.convertInvoice(result[i], jobData))
        // }

        for (const item of allInvoice) {
            try {
                if (Object.keys(item[0]).length != 0) {
                    const hasNonCamelCase = await this.containsNonCamelCaseKeys(item[0]);
                    const convertInvoice = await this.convertInvoice(item)
                    if (hasNonCamelCase) {
                        wrongHeaderInvoices.push(convertInvoice);
                    } else {
                        invoices.push(convertInvoice);
                    }
                }
            } catch (e) {
                console.log(e);
            }
        }
        // console.log("---------invoices Start----------")
        // console.log(invoices)
        // console.log("-----------invoices END--------")

        if (workbook?.worksheets?.length > 1) {
            let validationError: ValidationError = {
                property: "Unexpected error",
                constraints: {
                    message: "The invoice contains multiple sheets."
                }
            }
            const exception = new ValidationException([validationError]);
            await this.handleERROR(invoices[0], exception, invoices[0].eInvoiceNo, Source.SFTP);

            return emptyInvoice;
        }

        if (wrongHeaderInvoices?.length >= 1) {
            // console.log(invoices[0][0])
            let validationError: ValidationError = {
                property: "Unexpected error",
                constraints: {
                    message: "The invoice contains incorrect headers. Please maintain camel cases."
                }
            }
            const exception = new ValidationException([validationError]);
            await this.handleERROR(allInvoice[0][0], exception, allInvoice[0][0].eInvoiceNo, Source.SFTP);

            return emptyInvoice;
        }

        return invoices;
    }

    async convertInvoice(sheetData): Promise<CreateInvoiceDto> {

        // console.log("************* Call convertInvoice")
        const dto = new CreateInvoiceDto();
        sheetData.forEach((row, index) => {
            if (!row['eInvoiceNo']) {
                console.log("No eInvoice")
                return;
            }

            Object.entries(row).forEach(([key, value]) => {
                if (key.startsWith('supplierDetails.')) {
                    if (!dto.supplierDetails) { dto.supplierDetails = {} as SupplierDto }
                    if (key.split('.')[1] == 'partyIdentificationType' || key.split('.')[1] == 'type') {
                        dto.supplierDetails.partyIdentificationType = stringToEnumValue(PartyIdentificationType, value as unknown);
                    } else {
                        dto.supplierDetails[key.split('.')[1]] = value?.toString();
                    }
                } else if (key.startsWith('buyerDetails.')) {
                    if (!dto.buyerDetails) { dto.buyerDetails = {} as BuyerDto }
                    if (key.split('.')[1] == 'partyIdentificationType' || key.split('.')[1] == 'type') {
                        dto.buyerDetails.partyIdentificationType = stringToEnumValue(PartyIdentificationType, String(value));
                    } else {
                        dto.buyerDetails[key.split('.')[1]] = value?.toString();
                    }
                }
                else if (key.startsWith('shippingDetails.')) {
                    if (!dto.shippingDetails) { dto.shippingDetails = {} as ShippingDto }
                    dto.shippingDetails[key.split('.')[1]] = value?.toString();
                } else if (key.startsWith('invoiceDetails.')) {
                    if (!dto.invoiceDetails) { dto.invoiceDetails = [] }
                    if (!dto.invoiceDetails[index]) { dto.invoiceDetails[index] = {} as InvoiceDetailsDto }
                    if (key === 'invoiceDetails.taxAmountDetails.reason') key = 'invoiceDetails.taxAmountDetailsReason'
                    if (key === 'invoiceDetails.feeChargeDetails.rate') key = 'invoiceDetails.feeChargeDetailsRate'
                    if (key === 'invoiceDetails.feeChargeDetails.reason') key = 'invoiceDetails.feeChargeDetailsReason'
                    if (key === 'invoiceDetails.totalDiscountDetails.discountReason') key = 'invoiceDetails.totalDiscountDetailsDiscountReason'
                    dto.invoiceDetails[index][key.split('.')[1]] = value;
                } else if (key.startsWith('refNoOfCustomForm_1_9_etc.')) {
                    if (value) {
                        if (!dto.refNoOfCustomForm_1_9_etc) { dto.refNoOfCustomForm_1_9_etc = { documentType: "CustomImportForm" } as RefNoOfCustomForm1To9Dto }
                        dto.refNoOfCustomForm_1_9_etc[key.split('.')[1]] = value;
                    }
                } else if (key === 'refNoOfCustomForm_1_9_etc') {
                    if (value) {
                        if (!dto.refNoOfCustomForm_1_9_etc) {
                            dto.refNoOfCustomForm_1_9_etc = { documentType: "CustomImportForm", id: value } as RefNoOfCustomForm1To9Dto
                        }
                    }
                } else if (key.startsWith('freeTradeAgreement.')) {
                    if (value) {
                        if (!dto.freeTradeAgreement) { dto.freeTradeAgreement = { id: "FTA", documentType: "FreeTradeAgreement" } as FreeTradeAgreementDto }
                        dto.freeTradeAgreement[key.split('.')[1]] = value;
                    }
                } else if (key.startsWith('refNoOfCustomForm_2.')) {
                    if (value) {
                        if (!dto.refNoOfCustomForm_2) { dto.refNoOfCustomForm_2 = { documentType: "k2" } as RefNoOfCustomForm2Dto }
                        dto.refNoOfCustomForm_2[key.split('.')[1]] = value;
                    }
                } else if (key === "discountReason" ||
                    key === "smartOriginalInvRefNo" ||
                    key === "dueDate" ||
                    key === "salesOrderNumber" ||
                    key === "purchaseOrderNumber" ||
                    key === "customerAccountNumber" ||
                    key === "salesPerson" ||
                    key === "customerContactPersonName" ||
                    key === "shippingVia" ||
                    key === "shippingReference" ||
                    key === "lineNumber" ||
                    key === "purchaseOrderLine" ||
                    key === "itemNumber" ||
                    key === "remitToAddress" ||
                    key === "billToAddress" ||
                    key === "paymentId" ||
                    key === "totalDiscountAmount") {
                    if (!dto.extraFields) { dto.extraFields = {} as InvoiceExtraFieldsDto }
                    dto.extraFields[key as keyof InvoiceExtraFieldsDto] = value as any;
                }
                else {
                    dto[key] = value;
                }
            })
            dto.prepaymentReferenceNumber = dto['prepaymentRef'];
            dto.totalAdditionalDiscountDetails = [{
                'additionalDiscountAmount': dto?.totalAdditionalDiscountAmount || 0,
                'additionalDiscountReason': dto['discountReason']
            }]
            dto.feeChargeDetails = [{
                'amount': dto?.totalFeeChargeAmount || 0,
                'reason': dto['feeChargeDetails.reason']
            }]

            dto.invoiceDetails = (dto?.invoiceDetails || []).map((item) => {
                return {
                    productTariffCode: item.productTariffCode,
                    productDescription: item.productDescription,
                    quantity: item.quantity,
                    classification: CommonUtility.formatNumberString(item.classification, 3),
                    unitPrice: item.unitPrice,
                    taxType: CommonUtility.formatNumberString(item.taxType),
                    taxAmount: item.taxAmount,
                    taxRate: item.taxRate,
                    taxAmountDetails: [{
                        amount: item.taxAmount,
                        taxType: CommonUtility.formatNumberString(item['taxType']),
                        rate: item['taxRate'],
                        reason: item['taxAmountDetailsReason'],
                        taxScheme: item['taxScheme'],
                        taxSchemeID: item['taxSchemeID'],
                        taxSchemeAgencyID: item['taxSchemeAgencyID'],
                    }],
                    totalFeeChargeAmount: Number(item?.totalFeeChargeAmount || 0),
                    feeChargeAmount: item.feeChargeAmount,
                    feeChargeRate: item.feeChargeRate,
                    feeChargeDetails: [{
                        amount: item?.totalFeeChargeAmount || 0,
                        rate: item['feeChargeDetailsRate'] || 0,
                        reason: item['feeChargeDetailsReason'],
                    }],
                    originCountry: item.originCountry,
                    subTotal: item.subTotal,
                    lineTotalExcludingTax: item.lineTotalExcludingTax,
                    measurement: item.measurement,
                    totalDiscountAmount: item.totalDiscountAmount,
                    discountAmount: item.discountAmount,
                    discountRate: item.discountRate,
                    totalDiscountDetails: [{
                        discountAmount: item.totalDiscountAmount || 0,
                        discountRate: item['totalDiscountDetailsDiscountReason'] || 0,
                        discountReason: item['discountReason']
                    }]
                };
            });
        });
        // console.log("===========dto===========")
        // console.log(dto)
        // console.log("===========dto===========")
        const transformed = new CreateInvoiceDto();
        Object.assign(transformed, invoiceTransformer({
            eInvoiceNo: dto.eInvoiceNo,
            prepaymentReferenceNumber: dto.prepaymentReferenceNumber ? dto.prepaymentReferenceNumber : null,
            prepaymentAmount: dto.prepaymentAmount ? Number(dto.prepaymentAmount).toFixed(2) : 0.00,
            prepaymentDate: dto.prepaymentDate ? dto.prepaymentDate : null,
            prepaymentTime: dto.prepaymentTime ? dto.prepaymentTime : null,
            companyCode: dto.companyCode.toString(),
            freqOfBill: dto.freqOfBill,
            billRefNumber: dto.billRefNumber,
            countryCode: dto.countryCode,
            eInvoiceDate: await this.ExcelDateToJSDate(dto.eInvoiceDate),
            eInvoiceTime: dto.eInvoiceTime,
            totalExcludingTax: dto.totalExcludingTax ? Number(dto.totalExcludingTax).toFixed(2) : 0.00,
            totalIncludingTax: dto.totalIncludingTax ? Number(dto.totalIncludingTax).toFixed(2) : 0.00,
            totalNetAmount: dto.totalNetAmount ? Number(dto.totalNetAmount).toFixed(2) : 0.00,
            roundingAmount: dto.roundingAmount ? Number(dto.roundingAmount).toFixed(2) : 0.00,
            totalPayableAmount: Number(dto.totalPayableAmount).toFixed(2),
            invoiceVersion: dto.invoiceVersion.toString(),
            invoiceCurrencyCode: dto.invoiceCurrencyCode,
            originalInvRefNo: dto.originalInvRefNo,
            invoiceType: CommonUtility.formatNumberString(dto.invoiceType),
            billingStartDate: dto.billingStartDate ? await this.ExcelDateToJSDate(dto.billingStartDate) : null,
            billingEndDate: dto.billingEndDate ? await this.ExcelDateToJSDate(dto.billingEndDate) : null,
            exchangeRate: dto.exchangeRate ? parseFloat(dto.exchangeRate).toFixed(4) : 1.0000,
            paymentMode: dto.paymentMode,
            paymentTerms: dto.paymentTerms,
            refNoOfCustomForm_1_9_etc: dto.refNoOfCustomForm_1_9_etc,
            freeTradeAgreement: dto.freeTradeAgreement,
            refNoOfCustomForm_2: dto.refNoOfCustomForm_2,
            incoterms: dto.incoterms || undefined,
            totalAdditionalDiscountAmount: dto.totalAdditionalDiscountAmount ? Number(dto.totalAdditionalDiscountAmount).toFixed(2) : 0.00,
            totalAdditionalDiscountDetails: dto.totalAdditionalDiscountDetails,
            bankAccountNumber: dto.bankAccountNumber,
            totalFeeChargeAmount: dto.totalFeeChargeAmount ? Number(dto.totalFeeChargeAmount).toFixed(2) : 0.00,
            feeChargeDetails: dto.feeChargeDetails,
            issuerDigitalSignature: dto.issuerDigitalSignature,
            amountExemptedTax: dto.amountExemptedTax ? Number(dto.amountExemptedTax).toFixed(4) : 0.00,
            detailsOfTaxExemtion: dto.detailsOfTaxExemtion,
            supplierDetails: dto.supplierDetails,
            buyerDetails: dto.buyerDetails,
            shippingDetails: {
                ...dto.shippingDetails,
                shipmentFreightAllowanceChargeIndicator: Boolean(dto?.shippingDetails?.shipmentFreightAllowanceChargeIndicator),
                shipmentAllowanceChargeAmount: Number(dto?.shippingDetails?.shipmentAllowanceChargeAmount),
            },
            invoiceDetails: dto.invoiceDetails,
        }));
        // console.log("==============trans=========")
        // console.log(transformed)
        // console.log("==============trans=========")
        return transformed;
    }

    async getWorkBook(content, fileName: string) {
        const workbook = new Workbook();
        // await workbook.xlsx.load(content);
        const worksheet = await this.buildWorkSheet(workbook, fileName, content);
        let eInvoiceNoColumn = 0;
        let validatedDateTimeColumn = 0;
        let IrbmUINColumn = 0;
        let IrbmStatusColumn = 0;
        let qrCodeLinkColumn = 0;
        let qrHashCodeColumn = 0;
        let eInvoiceStatusColumn = 0;
        let errorColumn = 0;
        let companyCodeColumn = 0;
        let eInvoiceDateColumn = 0;
        if (worksheet) {
            worksheet.eachRow((row, rowNumber) => {
                try {
                    if (rowNumber === 1) {
                        // First row, get the column indices for each header
                        row.eachCell((cell, colNumber) => {
                            switch (cell.value) {
                                case 'eInvoiceNo':
                                    eInvoiceNoColumn = colNumber;
                                    break;
                                case 'validatedDateTime':
                                    validatedDateTimeColumn = colNumber;
                                    break;
                                case 'irbmUIN':
                                    IrbmUINColumn = colNumber;
                                    break;
                                case 'irbmStatus':
                                    IrbmStatusColumn = colNumber;
                                    break;
                                case 'qrCodeLink':
                                    qrCodeLinkColumn = colNumber;
                                    break;
                                case 'qrHashCode':
                                    qrHashCodeColumn = colNumber;
                                    break;
                                case 'eInvoiceStatus':
                                    eInvoiceStatusColumn = colNumber;
                                    break;
                                case 'error':
                                    errorColumn = colNumber;
                                    break;
                                case 'eInvoiceDate':
                                    eInvoiceDateColumn = colNumber;
                                    break;
                                case 'companyCode':
                                    companyCodeColumn = colNumber;
                                    break;
                                default:
                                    // Handle unexpected columns if necessary
                                    break;
                            }
                        });
                    }
                } catch (error) {
                    console.error(`Error processing row ${rowNumber}:`, error);
                }
            });
        }
        return {
            workbook,
            worksheet,
            eInvoiceNoColumn,
            eInvoiceDateColumn,
            companyCodeColumn,
            validatedDateTimeColumn,
            IrbmUINColumn,
            IrbmStatusColumn,
            qrCodeLinkColumn,
            qrHashCodeColumn,
            eInvoiceStatusColumn,
            errorColumn
        }
    }

    async getEnvoiceCompanyInfoFromXml(jsonData, originalPayloadMapper) {
        const transformedDatas = [];
        let mapping: any = originalPayloadMapper;
        let invoiceData: any = CommonUtility.getLeafPathValue(jsonData, mapping['root']);

        // check to convert data into array 
        if (Array.isArray(invoiceData)) {
            invoiceData = invoiceData;
        } else {
            invoiceData = [invoiceData];
        }

        // Filter out items with Category "DBT" for client geodis
        invoiceData = invoiceData?.filter(item => item?.Category !== "DBT");

        for (let index = 0; index < invoiceData.length; index++) {
            let item = invoiceData[index];
            try {
                transformedDatas[index] = {};
                transformedDatas[index].eInvoiceNo = CommonUtility.getLeafPathValue(item, mapping.payload['eInvoiceNo']) || "";
                transformedDatas[index].eInvoiceDate = await this.ExcelDateToJSDate(CommonUtility.getLeafPathValue(item, mapping.payload['eInvoiceDate']));
                const supplierDetailsTin = CommonUtility.getLeafPathValue(item, mapping.payload['supplierDetails.tin']);

                const department = await this.dataSource.query("select * from department where TIN = '" + supplierDetailsTin + "'");
                if (!department) {
                    transformedDatas[index].companyCode = "";
                } else {
                    transformedDatas[index].companyCode = department[0]?.companyCode || "";;
                }

            } catch (error) {
                console.log("errors", JSON.stringify(error));
            }


        }

        return transformedDatas;
    }



    async shouldMove(content, fileName, originalPayloadMapper): Promise<{ eInvoiceNo, validationStatus, eInvoiceDate, companyCode }[]> {
        if (this.isXMLFile(fileName)) {
            const xmlContent = content.toString('utf-8');
            const xmlObject = await parseStringPromise(xmlContent, { explicitArray: false });
            return this.getEnvoiceCompanyInfoFromXml(xmlObject, originalPayloadMapper);
        }
        let statuses = {};
        const {
            worksheet,
            eInvoiceNoColumn,
            eInvoiceStatusColumn,
            eInvoiceDateColumn,
            companyCodeColumn,
        } = await this.getWorkBook(content, fileName);
        if (worksheet) {
            worksheet.eachRow((row, rowNumber) => {
                try {
                    if (rowNumber !== 1) {
                        // Other rows, update cells based on eInvoiceNo and status
                        const eInvoiceNo = row.getCell(eInvoiceNoColumn).value as string;
                        const validationStatus = row.getCell(eInvoiceStatusColumn).value;
                        const eInvoiceDate = row.getCell(eInvoiceDateColumn).value;
                        const companyCode = row.getCell(companyCodeColumn).value;
                        statuses[eInvoiceNo] = {
                            eInvoiceNo,
                            validationStatus,
                            eInvoiceDate,
                            companyCode
                        };
                    }
                } catch (error) {
                    console.error(`Error processing row ${rowNumber}:`, error);
                }
            });
        }
        const result = []
        for (let value of Object.values(statuses)) {
            result.push(value);
        }
        return result;
    }


    async writeSchedulerResponseXML(xmlData, eInvoiceNo, validationStatus, response, originalPayloadMapper) {

        let mapping: any = originalPayloadMapper;
        let invoiceData: any = CommonUtility.getLeafPathValue(xmlData, mapping['root']);

        let processedInvoiceData = Array.isArray(invoiceData) ? invoiceData : [invoiceData];
        const invoiceNo = mapping.payload['eInvoiceNo'];
        let invoiceIndex = processedInvoiceData?.findIndex(v => v[invoiceNo] === eInvoiceNo);
        const rootPath = mapping['root'];

        if (invoiceIndex !== -1) {
            processedInvoiceData[invoiceIndex].Acknowledgement = {
                IrbmStatus: response?.irbmStatus,
                IrbmUIN: response?.IrbmUIN,
                ValidatedDateTime: response?.validatedDateTime,
                QrCodeLink: response?.qrCodeLink,
                QrHashCode: response?.encodedQrCode,
                EInvoiceStatus: validationStatus,
                Error: response?.validationError
            };

            if (!Array.isArray(invoiceData)) {
                xmlData[rootPath] = processedInvoiceData[0];
            } else {
                xmlData[rootPath] = processedInvoiceData;
            }
        }

        return xmlData;
    }

    async writeSchedulerResponse(content, eInvoiceNo, validationStatus, response, fileName) {
        const {
            workbook,
            worksheet,
            eInvoiceNoColumn,
            validatedDateTimeColumn,
            IrbmUINColumn,
            IrbmStatusColumn,
            qrCodeLinkColumn,
            qrHashCodeColumn,
            eInvoiceStatusColumn,
            errorColumn
        } = await this.getWorkBook(content, fileName);
        if (worksheet) {
            worksheet.eachRow((row, rowNumber) => {
                try {
                    if (rowNumber !== 1) {
                        // Other rows, update cells based on eInvoiceNo and status
                        const currentCell = row.getCell(eInvoiceNoColumn);

                        if (currentCell?.value === eInvoiceNo) {
                            row.getCell(eInvoiceStatusColumn).value = validationStatus;

                            switch (validationStatus) {
                                case EInvoiceStatus.FAILED:
                                case EInvoiceStatus.REJECTED:
                                case EInvoiceStatus.INVALID:
                                    row.getCell(errorColumn).value = response?.validationError;
                                    break;
                                case EInvoiceStatus.VALIDATED:
                                    row.getCell(validatedDateTimeColumn).value = response?.validatedDateTime;
                                    row.getCell(IrbmUINColumn).value = response?.IrbmUIN;
                                    row.getCell(IrbmStatusColumn).value = response?.irbmStatus;
                                    row.getCell(qrCodeLinkColumn).value = response?.qrCodeLink;
                                    row.getCell(qrHashCodeColumn).value = response?.encodedQrCode;
                                    break;
                                default:
                                    // Handle unexpected statuses if necessary
                                    break;
                            }
                            console.info(`JOB[${eInvoiceNo}][Success] updateRow`, validationStatus, response);
                            console.info(`JOB[${eInvoiceNo}][Success] updateRow column`, { validationStatus }, { response });
                        }
                    }
                } catch (error) {
                    console.error(`Error processing row ${rowNumber}:`, error);
                }
            });
        }
        return await this.writeWorkbook(workbook, fileName);
    }

    setNestedValue(obj: any, path: string, value: any) {
        const keys = path.split('.');
        const lastKey = keys.pop();
        const target = keys.reduce((acc, key) => acc[key] ??= {}, obj);
        if (lastKey) target[lastKey] = value;
    }

    async updateXMLFile(jobData: JobData): Promise<Buffer> {
        const xmlContent = jobData.content.toString('utf-8');
        let xmlObject = await parseStringPromise(xmlContent, { explicitArray: false });
        let mapping: any;

        mapping = jobData?.originalPayloadMapper;
        let rootPath = mapping['root'];

        // console.log("rootPath", rootPath, xmlObject);

        if (Array.isArray(CommonUtility.getLeafPathValue(xmlObject, mapping['root']))) {
            CommonUtility.getLeafPathValue(xmlObject, mapping['root'])?.forEach((data: any) => {
                data.Acknowledgement = {
                    IrbmStatus: '',
                    IrbmUIN: '',
                    ValidatedDateTime: '',
                    QrCodeLink: '',
                    QrHashCode: '',
                    EInvoiceStatus: '',
                    Error: ''
                };
            });
        } else {
            CommonUtility.getLeafPathValue(xmlObject, mapping['root']).Acknowledgement = {
                IrbmStatus: '',
                IrbmUIN: '',
                ValidatedDateTime: '',
                QrCodeLink: '',
                QrHashCode: '',
                EInvoiceStatus: '',
                Error: ''
            };
        }

        const builder = new Builder();
        const updatedXml = builder.buildObject(xmlObject);

        return Buffer.from(updatedXml);
    }

    async buildWorkSheet(workbook: Workbook, fileName: string, content: Buffer) {
        if (this.isExcelFile(fileName)) {
            await workbook.xlsx.load(content);
            return workbook.worksheets[0];
        } else if (this.isCSVFile(fileName)) {
            const worksheet = workbook.addWorksheet('Sheet1');

            await this.streamCsvToWorksheet(content, worksheet);

            return worksheet;
        } else throw new Error("Unsupported file type");
    }

    writeWorkbook(workbook: Workbook, fileName: string) {
        if (this.isExcelFile(fileName)) {
            // Convert workbook to values-only by copying values (no formulas) and returning the buffer
            workbook.eachSheet((sheet) => {
                sheet.eachRow((row) => {
                    row.eachCell((cell) => {
                        // Replace formula with its evaluated value
                        if (cell.type === ValueType.Formula) {
                            cell.value = cell.result;
                        }
                    });
                });
            });
            return workbook.xlsx.writeBuffer() as Promise<Buffer>;
        }
        else if (this.isCSVFile(fileName)) {
            return workbook.csv.writeBuffer() as Promise<Buffer>;
        } else {
            throw new Error("Unsupported file type");
        }
    }


    async updateFile(jobData: JobData): Promise<Buffer> {
        try {
            if (this.isXMLFile(jobData.fileName)) return this.updateXMLFile(jobData);
            else if (this.isExcelOrCSVFile(jobData.fileName)) {
                const workbook = new Workbook();
                const newWorkbook = new Workbook();
                const worksheet = await this.buildWorkSheet(workbook, jobData.fileName, jobData.content);
                const newWorsheet = newWorkbook.addWorksheet(worksheet.name)
                if (worksheet) await this.addFieldsToWorksheet(worksheet, newWorsheet);
                return this.writeWorkbook(newWorkbook, jobData.fileName);
            }
            else throw new Error("Unsupported file type");
        } catch (e) {
            console.error("error updateFile ", e);
        }
    }

    logForMinimumFields(eInvoiceNo: any, eInvoiceDate: any, companyCode: any): string {
        let logMessage = "";
        let logYear = eInvoiceDate ? dayjs(eInvoiceDate).year() : new Date().getFullYear();
        if (!eInvoiceDate) logMessage += `eInvoiceDate, `;
        if (!eInvoiceNo) logMessage += `eInvoiceNo, `;
        if (!companyCode) logMessage += `companyCode, `;
        if (logMessage) this.loggerService.logInvoice(`${eInvoiceNo ? eInvoiceNo : "123456789"}-${logYear}-${companyCode ? companyCode : "ABCD"}`, `Invoice Don't Have minimum information- ${logMessage} is missing`, true);
        return logMessage;
    }

    async addFieldsToWorksheet(worksheet: Worksheet, newWorsheet: Worksheet) {
        let eInvoiceNoColumn = -1;
        let eInvoiceDateColumn = -1;
        let companyCodeColumn = -1;
        worksheet.eachRow((row, rowNumber) => {
            if (rowNumber === 1) {
                const rowArr = [
                    'eInvoiceNo',
                    'validatedDateTime',
                    'irbmUIN',
                    'irbmStatus',
                    'qrCodeLink',
                    'qrHashCode',
                    'eInvoiceStatus',
                    'error',
                ];
                row.eachCell((cell, colNumber) => {
                    if (cell.value === 'eInvoiceNo') eInvoiceNoColumn = colNumber;
                    else rowArr.push(String(cell.value))

                    if (cell.value === 'eInvoiceDate') eInvoiceDateColumn = colNumber;
                    if (cell.value === 'companyCode') companyCodeColumn = colNumber;

                });
                newWorsheet.addRow(rowArr);
            } else {
                const rowArr = [];
                row.eachCell((cell, colNumber) => {
                    // Replace formula with its evaluated value
                    const cellValue = cell.type === ValueType.Formula ? cell.result : cell.value;
                    const logCheck = this.logForMinimumFields(row.getCell(eInvoiceNoColumn).value, row.getCell(eInvoiceDateColumn).value, row.getCell(companyCodeColumn).value);
                    const eInvoiceStatusCol = 6;
                    const errorCol = 7;
                    if (logCheck) {
                        rowArr[eInvoiceStatusCol] = "Un-processable";
                        rowArr[errorCol] = `Invoice Don't Have minimum information- ${logCheck} is missing`;
                    }
                    if (colNumber === eInvoiceNoColumn) {
                        rowArr[0] = cellValue;
                    } else {
                        rowArr[colNumber + 6] = cellValue;
                    }
                });
                if (eInvoiceNoColumn !== 1) rowArr.splice(eInvoiceNoColumn + 6, 1);
                newWorsheet.addRow(rowArr);
            }
        })
    }

    // async addFieldsToWorksheet(worksheet: Worksheet, newWorsheet: Worksheet) {
    //     let eInvoiceNoColumn = -1;
    //     worksheet.eachRow((row, rowNumber) => {
    //         if (rowNumber === 1) {
    //             const rowArr = [
    //                 'eInvoiceNo',
    //                 'validatedDateTime',
    //                 'irbmUIN',
    //                 'irbmStatus',
    //                 'qrCodeLink',
    //                 'qrHashCode',
    //                 'eInvoiceStatus',
    //                 'error',
    //             ];
    //             row.eachCell((cell, colNumber) => {
    //                 if (cell.value === 'eInvoiceNo') eInvoiceNoColumn = colNumber;
    //                 else rowArr.push(String(cell.value))
    //             });
    //             newWorsheet.addRow(rowArr);
    //         } else {
    //             const rowArr = [];
    //             row.eachCell((cell, colNumber) => {
    //                 if (colNumber === eInvoiceNoColumn) rowArr[0] = cell.value
    //                 else rowArr[colNumber + 6] = cell.value;
    //             });
    //             if (eInvoiceNoColumn !== 1) rowArr.splice(eInvoiceNoColumn + 6, 1)
    //             newWorsheet.addRow(rowArr);
    //         }
    //     })
    // }



    async parseExcelFile(fileBuffer: Buffer, fileName: string): Promise<any> {
        try {
            let fileNameWithPath;
            if (this.storageService && this.helperConfigService.manualUploadBackupPath.backupPath) {

                // await this.storageService.ensureDirectoryExists(backupPath);

                const originalFileName = path.basename(fileName);
                const timestamp = new Date().toISOString().replace(/[-:.]/g, '');
                const ext = path.extname(originalFileName);
                const baseName = path.basename(originalFileName, ext);
                const uniqueFileName = `${baseName}_${timestamp}${ext}`;
                console.log(`Uploading blob: ${uniqueFileName}`);

                // Create a temporary file with the invoice data
                // const tempFilePath = `/tmp/${uniqueFileName}`;
                // fs.writeFileSync(tempFilePath, fileBuffer);
                // Use azureStorageService to upload the file

                fileNameWithPath = `${this.helperConfigService.manualUploadBackupPath.backupPath}/${uniqueFileName}`;

                const fileUploadMessage = await this.storageService.uploadBuffer(fileBuffer, fileNameWithPath);

                // Remove the temporary file
                // fs.unlinkSync(tempFilePath);
                console.log(`Upload ${fileUploadMessage} successfully`);
            }

            const workbook = new Workbook();
            // Convert to Node.js Buffer if needed
            const nodeBuffer = Buffer.isBuffer(fileBuffer) ? fileBuffer : Buffer.from(fileBuffer);
            const readableStream = Readable.from(nodeBuffer);

            // Load the Excel workbook from the readable stream
            await workbook.xlsx.read(readableStream);

            const worksheet = workbook.getWorksheet(1);
            // await this.processHyperlinks(worksheet);
            // const jsonData = XLSX.utils.sheet_to_json(worksheet);

            const jsonData: any[] = [];
            // Iterate through rows and columns
            worksheet.eachRow((row, rowNumber) => {
                // if (rowNumber === 1) return; // Skip header row (optional)
                const rowData: any = {};
                row.eachCell({ includeEmpty: true }, (cell, colNumber) => {
                    // Access cell value with `cell.value`
                    // Customize this based on your column mapping or data needs
                    rowData[colNumber] = cell.value;
                });
                jsonData.push(rowData);
            });
            // // console.log('json data', jsonData);

            let transformedData = await this.transformExcelJson(jsonData);

            if (transformedData.length && worksheet) {
                for (let index = 0; index < transformedData.length; index++) {
                    const element: CreateInvoiceDto = transformedData[index];

                    if (element?.supplierDetails?.partyIdentificationType?.length <= 0) {
                        const supplierDetails = await this.departmentService.getSupplierFromCompanyCode(element?.companyCode)

                        if (['01', '02', '03', '04'].includes(element?.invoiceType)) {
                            element.supplierDetails = (supplierDetails as SupplierDto)
                        }

                        if (['11', '12', '13', '14'].includes(element?.invoiceType)) {
                            element.buyerDetails = (supplierDetails as BuyerDto)
                        }
                    }

                    // console.log("transformedData" ,transformedData['eInvoiceDate'], transformedData['billingStartDate'],  transformedData['billingStartDate'])
                    // jobData.year = Number(this.convertDate(element['eInvoiceDate'].toString()).split('-')[0]);
                    // jobData.eInvoiceNo = element['eInvoiceNo'];
                    // let invoiceType = element['invoiceType'];
                    // this.fileParser.addLog(`Invoice info `, { eInvoiceNo: jobData.eInvoiceNo, year: jobData.year, invoiceType }, jobData);
                    // console.log(element);
                    // await this.createInvoice(element);
                    await this.invoiceService.createOriginalPayload(element, Source.UPLOAD, fileNameWithPath);
                }


            } else {
                console.error("Worksheet empty");
            }


        } catch (error) {
            console.error("Error parsing Excel file:", error);
            // Handle the error appropriately (log, throw custom exception, etc.)
        }
    }

    async transformExcelJson(data: any[]): Promise<any[]> {
        if (data.length < 3) {
            throw new Error('Invalid input format: Expected minium 3 elements in the array.');
        }

        const headers = data[0];
        const nestedKeys = data[1];
        const dataLength = Object.keys(nestedKeys).length - 1;
        // console.log(headers, nestedKeys, dataLength);

        const arrayResult: any = [];

        const coreField = ['core', 'supplierDetails', 'buyerDetails', 'shippingDetails', 'invoiceDetails'];
        const dateField = ['eInvoiceDate', 'billingStartDate', 'billingEndDate'];
        const numberField = ['totalExcludingTax', 'totalIncludingTax', 'subTotal', 'amountExemptedTax', 'taxAmount', 'totalAdditionalDiscountAmount', 'roundingAmount', 'totalPayableAmount', 'totalNetAmount']
        // const summationFields = ['totalExcludingTax', 'totalIncludingTax', 'totalPayableAmount', 'totalNetAmount', 'totalAdditionalDiscountAmount'];
        const taxKeys = ['taxAmount', 'taxRate', 'taxType', 'taxAmountDetailsReason', 'taxScheme', 'taxSchemeID', 'taxSchemeAgencyID'];
        const feeChargeKeys = ['feeChargeRate', 'feeChargeAmount'];
        const discountKeys = ['discountRate', 'discountAmount'];

        for (let index = 2; index < data.length; index++) {
            const result: any = {};

            const eInvoiceIndex = arrayResult.findIndex((x) => x.eInvoiceNo == data[index][1]);
            const invoiceDetailsLength = (eInvoiceIndex != -1) ? arrayResult[eInvoiceIndex]['invoiceDetails'].length : 0;
            if (eInvoiceIndex != -1) {
                arrayResult[eInvoiceIndex]['invoiceDetails'].push({
                    taxAmountDetails: [{}],
                    feeChargeDetails: [{}],
                    totalDiscountDetails: [{}]
                })
            }
            for (let i = 0; i < dataLength; i++) {
                let keyHeader = headers[i] != undefined ? headers[i].toString().trim() : '';

                if (coreField.includes(keyHeader)) {

                    if (eInvoiceIndex == -1) {
                        if (keyHeader == 'core') {
                            if (nestedKeys[i] == 'orginalInvoiceNo') {
                                result['originalInvRefNo'] = data[index][i]
                            } else {
                                if (numberField.includes(nestedKeys[i])) {
                                    result[nestedKeys[i]] = data[index][i] ? Number(data[index][i]).toFixed(4) : 0.00;
                                } else {
                                    result[nestedKeys[i]] = data[index][i] ? data[index][i].toString() : null;
                                }
                            }
                        } else if (keyHeader == 'invoiceDetails') {
                            if (!(keyHeader in result)) {
                                result[keyHeader] = []
                                result[keyHeader].push({
                                    taxAmountDetails: [{}],
                                    feeChargeDetails: [{}],
                                    totalDiscountDetails: [{}]
                                })
                            }
                            if (taxKeys.includes(nestedKeys[i])) {
                                result[keyHeader][0]['taxAmountDetails'][0][this.keyMap(nestedKeys[i])] = data[index][i]
                            }
                            else if (feeChargeKeys.includes(nestedKeys[i])) {
                                result[keyHeader][0]['feeChargeDetails'][0][this.keyMap(nestedKeys[i])] = data[index][i] || null
                            }
                            else if (discountKeys.includes(nestedKeys[i])) {
                                result[keyHeader][0]['totalDiscountDetails'][0][this.keyMap(nestedKeys[i])] = data[index][i] || null
                            }
                            else {
                                result[keyHeader][0][this.keyMap(nestedKeys[i])] = data[index][i]
                            };
                        } else {
                            if (!(keyHeader in result)) {
                                result[keyHeader] = {}
                            }
                            result[keyHeader][nestedKeys[i]] = data[index][i] ? data[index][i].toString() : null;
                        }
                    } else {
                        if (keyHeader == 'invoiceDetails') {
                            arrayResult[eInvoiceIndex][keyHeader][invoiceDetailsLength][this.keyMap(nestedKeys[i])] = data[index][i];

                            if (taxKeys.includes(nestedKeys[i])) {
                                arrayResult[eInvoiceIndex][keyHeader][invoiceDetailsLength]['taxAmountDetails'][0][this.keyMap(nestedKeys[i])] = data[index][i]
                            }
                            else if (feeChargeKeys.includes(nestedKeys[i])) {
                                arrayResult[eInvoiceIndex][keyHeader][invoiceDetailsLength]['feeChargeDetails'][0][this.keyMap(nestedKeys[i])] = data[index][i] || null
                            }
                            else if (discountKeys.includes(nestedKeys[i])) {
                                arrayResult[eInvoiceIndex][keyHeader][invoiceDetailsLength]['totalDiscountDetails'][0][this.keyMap(nestedKeys[i])] = data[index][i] || null
                            }
                            else {
                                arrayResult[eInvoiceIndex][keyHeader][invoiceDetailsLength][this.keyMap(nestedKeys[i])] = data[index][i]
                            }
                        }
                        // else if (keyHeader == 'core' && summationFields.includes(nestedKeys[i])) {
                        //     arrayResult[eInvoiceIndex][nestedKeys[i]] = (arrayResult[eInvoiceIndex][nestedKeys[i]] ?? 0) + (data[index][i] ?? 0);
                        // }
                    }
                }

            }

            if ('eInvoiceNo' in result && result['eInvoiceNo'] && eInvoiceIndex == -1) {
                arrayResult.push(result)
            }
        }
        for (let index = 0; index < arrayResult.length; index++) {

            arrayResult[index].eInvoiceDate = await this.ExcelDateToJSDate(arrayResult[index].eInvoiceDate);
            arrayResult[index].billingStartDate = arrayResult[index].billingStartDate != null ? await this.ExcelDateToJSDate(arrayResult[index].billingStartDate) : arrayResult[index].billingStartDate;
            arrayResult[index].billingEndDate = arrayResult[index].billingEndDate != null ? await this.ExcelDateToJSDate(arrayResult[index].billingEndDate) : arrayResult[index].billingEndDate;

            // console.log("============================");
            // console.log(arrayResult[index])
            // console.log("============================");
        }
        // throw new Error('Invalid input format: Expected minium 3 elements in the array.');

        return arrayResult;

    }

    keyMap(key: string) {
        const map = {
            'subtotal': 'subTotal',
            'taxAmount': 'amount',
            'taxRate': 'rate',
            'taxAmountDetailsReason': 'reason',
            'feeChargeRate': 'rate',
            'feeChargeAmount': 'amount',

        }
        return key in map ? map[key] : key;
    }

    async createInvoice(dto: CreateInvoiceDto) {
        try {
            const errors = await validate(dto);
            if (errors.length < 1) {
                try {
                    //   const { year } = jobData.invoices.get(dto.eInvoiceNo)
                    const invoiceRo = await this.invoiceService.createInvoiceAndValidateWithIrbm(dto);
                    // this.addLog(`Successfully invoice created`, invoiceRo, jobData);
                    // this.saveStatusResponse(dto.eInvoiceNo, jobData);
                    // console.info(`JOB[${jobData.jobId}][Success] validateAndCreateInvoice`);
                    return invoiceRo
                } catch (error) {
                    // console.error(`JOB[${jobData.jobId}][Error] validateAndCreateInvoice `, error);
                    // await this.catchError(dto, error, jobData)
                    console.error(error);
                    await this.handleERROR(dto, error, dto.eInvoiceNo, Source.SFTP)
                }
            } else {
                const exception = new ValidationException(errors);
                // console.error(`JOB[${jobData.jobId}][Error] validateAndCreateInvoice `, errors);
                // await this.catchError(dto, exception)
                console.error(exception);
                await this.handleERROR(dto, exception, dto.eInvoiceNo, Source.SFTP)
            }
        } catch (error) {
            // console.error(`JOB[${jobData.jobId}][Error] validateAndCreateInvoice `, error);
            // await this.catchError(dto, error, jobData)
            console.error(error);
            await this.handleERROR(dto, error, dto.eInvoiceNo, Source.SFTP)
        }
    }

    private async streamCsvToWorksheet(content: Buffer, worksheet: Worksheet): Promise<void> {
        const readableStream = new Readable();
        readableStream.push(content);
        readableStream.push(null); // End of stream

        return new Promise((resolve, reject) => {
            readableStream
                .pipe(parse({ headers: false, trim: true }))
                .on('data', (row: string[]) => {
                    worksheet.addRow(row); // Add each parsed row to the worksheet
                })
                .on('end', () => {
                    resolve(); // Resolves when the stream ends
                })
                .on('error', (error) => {
                    reject(error); // Rejects if an error occurs during streaming
                });
        });
    }

}
