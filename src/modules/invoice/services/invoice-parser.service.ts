import { HttpException, HttpStatus, Injectable, Optional, Inject, forwardRef } from "@nestjs/common";
//import { SftpClientService } from "nest-sftp";
//import { ConfigService } from "@nestjs/config";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import { FileParserService, JobData } from "src/modules/commons/invoice/services/file-parser.service";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { validate } from "class-validator";
import { Source } from "src/modules/commons/invoice/entities/enum/source.enum";
import { ValidationException } from "src/common/exceptions/validation.exception";
import { EInvoiceStatus } from "src/modules/commons/invoice/constants/e-invoice-status";
//import { Workbook } from "exceljs";
//import { Readable } from "stream";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import dayjs from "dayjs";
import { randomUUID } from "crypto";
//import { ActionType } from "src/modules/commons/audit/constants/action-type";
import { Builder, parseStringPromise } from 'xml2js';
import { DataMappingService } from "src/modules/data_mapping/services/data_mapping.service";
//import { ModifySFTPFileProcessor } from "../../sftp/processors/modify-sftp-file.processor";
//import { AzureStorageService } from "src/modules/azure_blob/azure-storage.service";
import { STORAGE_SERVICE, StorageService } from "src/modules/storage_adapter/storage.interface";
import { InvoiceIO } from "src/modules/invoice/services/invoice-io.service";
import { SftpProcess } from "src/modules/sftp/entities/sftp-process.entity";
import { Repository } from "typeorm";
import { InjectRepository } from "@nestjs/typeorm";
import { CreateSftpProcessDto } from "src/modules/sftp/dto/sftp-process.dto";
import { SftpProcessService } from "src/modules/sftp/services/sftp-process.service";
import { SFTPClientService } from "src/modules/sftp_client/services/sftpclient.service";
import { UtilsService } from "src/shared/services/utils.service";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";
import { LoggerService } from "../../../shared/services/logger.service";
@Injectable()
export class InvoiceParser {
    constructor(
        @Inject(STORAGE_SERVICE) private readonly storageService: StorageService,
        // private readonly sftpClient: SftpClientService,
        // private readonly config: ConfigService,
        private readonly invoiceService: InvoiceService,
        private readonly auditTrailService: AuditTrailService,
        private readonly fileParser: FileParserService,
        private readonly dataMappingService: DataMappingService,
        @Optional() private readonly sftpClientService: SFTPClientService,
        //private modifySFTMProccessor: ModifySFTPFileProcessor,
        @Inject(forwardRef(() => InvoiceIO)) private readonly invoiceIO: InvoiceIO,
        // @Optional() private azureStorageService?: AzureStorageService,
        @Inject(SftpProcessService) private readonly sftpProcessService: SftpProcessService | null,
        @InjectRepository(SftpProcess)
        private readonly sftpProcess: Repository<SftpProcess>,
        private readonly utilsService: UtilsService,
        private readonly loggerService: LoggerService
    ) { }
    async parse(jobData: JobData) {
        try {
            jobData.content = await this.storageService.downloadFileAsBuffer(`${jobData.inboundPath}/${jobData.fileName}`) as Buffer;
            await this.moveFileToProcessing(jobData);
            const { jobId, inboundPath, outboundPath, logsPath, processingPath, backupPath, archivePath, clientOutbound, client, fileName, time } = jobData;
            this.fileParser.addLog(`Started parsing`, { jobId, inboundPath, outboundPath, logsPath, processingPath, backupPath, archivePath, client, fileName, time }, jobData);
            this.fileParser.addLog(`Path `, `${jobData.inboundPath}/${jobData.fileName}`, jobData);
            const transformed = await this.fileParser.parseFile(jobData);

            const uniqueKeys = [];
            const validInvoiceUniqueKey = [];
            jobData.invoices.forEach((invoice) => {
                uniqueKeys.push(`${invoice.eInvoiceNo}-${invoice.year}-${invoice.companyCode}`);
            });
            jobData.uniqueKeys = uniqueKeys;
            for (const invoiceItem of transformed) {
                if (!invoiceItem?.eInvoiceNo || !invoiceItem?.companyCode || !invoiceItem?.eInvoiceDate || !invoiceItem?.invoiceType) {
                    console.info(`JOB[${jobData.jobId}][Failed] parse. Invoice Don't Have minimum information.`);
                    this.fileParser.addLog(`Invoice Don't Have minimum information`, invoiceItem, jobData);
                    return;
                }

                let year = dayjs(invoiceItem?.eInvoiceDate).year();

                if (jobData?.department?.companyCode !== invoiceItem?.companyCode) {
                    this.loggerService.logInvoice(`${invoiceItem?.eInvoiceNo}-${year}-${invoiceItem?.companyCode}`, `Invoice Company code Don't match with the entity invoice inbound path company code.`, true);
                    console.info(`JOB[${jobData.jobId}][Failed] parse. Invoice Company code Don't match with the entity invoice inbound path company code.`);
                    this.fileParser.addLog(`Invoice Company code Don't match with the entity invoice inbound path company code.`, invoiceItem, jobData);
                }

                this.loggerService.logInvoice(`${invoiceItem.eInvoiceNo}-${year}-${invoiceItem.companyCode}`, `${invoiceItem.eInvoiceNo}:- The invoice is successfully parsed from the SFTP file- ${jobData.fileName}`, true);
                validInvoiceUniqueKey.push(`${invoiceItem.eInvoiceNo}-${year}-${invoiceItem.companyCode}`);

                await this.invoiceService.createOriginalPayload(invoiceItem, jobData.interface, `${jobData.inboundPath}/${jobData.fileName}`)
                this.loggerService.logInvoice(`${invoiceItem.eInvoiceNo}-${year}-${invoiceItem.companyCode}`, `${invoiceItem.eInvoiceNo}:- OriginalPayload is created successfully, originalPayload: ${JSON.stringify(invoiceItem)}`)
                // await this.validateAndCreateInvoice(invoiceItem, jobData);
            }

            // store file info in sftp process db
            if (this.sftpProcessService) {
                const now = new Date();
                now.setMinutes(now.getMinutes() + 8);
                const createSftpProcessDto = new CreateSftpProcessDto();
                createSftpProcessDto.name = fileName;
                createSftpProcessDto.systemName = `${jobData.time}-${jobData.fileName}`;
                createSftpProcessDto.processingPath = processingPath;
                createSftpProcessDto.outboundPath = outboundPath;
                createSftpProcessDto.numberOfInvoice = transformed?.length;
                createSftpProcessDto.invoiceNumbers = validInvoiceUniqueKey;
                createSftpProcessDto.nextHitTime = now;
                createSftpProcessDto.clientOutboundPath = clientOutbound;

                await this.sftpProcessService.create(createSftpProcessDto);
            } else {
                console.log('No need to create record in sftpProcess because sftp service is not enabled.');
            }

            // no need, it is handled by another scheduler
            // await this.checkMoveOutBound(jobData);
            await this.saveLog(jobData);
            console.info(`JOB[${jobData.jobId}][Success] parse`);

        } catch (error) {
            console.error(`JOB[${jobData.jobId}][Error] parse `, error);
            this.fileParser.addLog(`Error parse`, error, jobData);
        }
    }


    async validateAndCreateInvoice(dto: CreateInvoiceDto, jobData: JobData) {
        try {
            const errors = await validate(dto);
            if (errors.length < 1) {
                try {
                    const { year } = jobData.invoices.get(dto.eInvoiceNo);
                    const invoiceMapping = await this.dataMappingService.dataMappingObjects(dto);
                    const invoiceRo = await this.invoiceService.createInvoiceAndValidateWithIrbm({
                        ...invoiceMapping,
                        source: Source.SFTP,
                        sftpData: JSON.stringify({
                            eInvoiceNo: dto.eInvoiceNo,
                            year,
                            jobId: jobData.jobId,
                            client: jobData.client,
                            fileName: jobData.fileName,
                            inboundPath: jobData.inboundPath,
                            outboundPath: jobData.outboundPath,
                            logsPath: jobData.logsPath,
                            processingPath: jobData.processingPath,
                            backupPath: jobData.backupPath,
                            archivePath: jobData.archivePath,
                            uniqueKeys: jobData.uniqueKeys,
                            time: jobData.time,
                        }),
                    });
                    this.fileParser.addLog(`Successfully invoice created`, invoiceRo, jobData);
                    console.info(`JOB[${jobData.jobId}][Success] validateAndCreateInvoice`);
                } catch (error) {
                    console.error(`JOB[${jobData.jobId}][Error] validateAndCreateInvoice `, error);
                    await this.catchError(dto, error, jobData)
                }
            } else {
                const exception = new ValidationException(errors);
                console.error(`JOB[${jobData.jobId}][Error] validateAndCreateInvoice `, errors);
                await this.catchError(dto, exception, jobData)
            }
        } catch (error) {
            console.error(`JOB[${jobData.jobId}][Error] validateAndCreateInvoice `, error);
            await this.catchError(dto, error, jobData)
        }
    }

    async catchError(dto, error, jobData) {
        await this.fileParser.handleERROR(dto, error, '/invoice');
        this.fileParser.addLog(`Error creating invoice`, error, jobData);
        await this.saveFailedResponse(dto.eInvoiceNo, error, jobData);
    }

    async saveFailedResponse(eInvoiceNo: string, response, jobData: JobData) {
        try {
            await this.saveResponse(eInvoiceNo, EInvoiceStatus.FAILED, response, jobData);
            console.info(`JOB[${jobData.jobId}][Success] saveFailedResponse`);
        } catch (e) {
            console.error(`JOB[${jobData.jobId}][Error] saveFailedResponse `, e);
        }
    }

    isInvoiceCompleted(eInvoiceStatus): boolean {
        return [EInvoiceStatus.FAILED, EInvoiceStatus.INVALID, EInvoiceStatus.REJECTED, EInvoiceStatus.VALIDATED, EInvoiceStatus.ACCEPTED, EInvoiceStatus.CANCELLED].includes(eInvoiceStatus)
    }

    async saveResponse(eInvoiceNo: string, eInvoiceStatus, response, jobData: JobData) {
        try {
            const invoieJobData = jobData.invoices.get(eInvoiceNo);
            invoieJobData.validationStatus = eInvoiceStatus;
            invoieJobData.response = response;
            invoieJobData.completed = this.isInvoiceCompleted(eInvoiceStatus)
            jobData.invoices.set(eInvoiceNo, invoieJobData);
            console.info(`JOB[${jobData.jobId}][Success] saveResponse`);
        } catch (e) {
            console.error(`JOB[${jobData.jobId}][Error] saveResponse `, e);
        }
    }

    async checkMoveOutBound(job: JobData) {
        console.info(`JOB[${job.jobId}][INIT] checkMoveOutBound`, job.uniqueKeys);
        const processingPath = `${job.processingPath}/${job.time}-${job.fileName}`;
        try {

            if (!job.content) {
                job.content = await this.storageService.downloadFileAsBuffer(processingPath) as Buffer;
            }
            let xmlObject;
            if (this.fileParser.isXMLFile(job.fileName)) {
                const xmlContent = job.content.toString('utf-8');
                xmlObject = await parseStringPromise(xmlContent, { explicitArray: false });
            }

            let allCompleted = true;
            const invoices = await this.auditTrailService.getInvoicesStatus(job.uniqueKeys);
            if (!invoices || invoices?.length < 1) {
                console.info(`JOB[${job.jobId}][ONGOING] checkMoveOutBound no invoice found`);
                return;
            }
            invoices.forEach((invoice) => {
                if (!this.isInvoiceCompleted(invoice.eInvoiceStatus)) {
                    allCompleted = false;
                }
            });
            console.info(`JOB[${job.jobId}][ONGOING] checkMoveOutBound`, invoices);
            if (allCompleted) {
                for (let invoice of invoices) {
                    try {
                        if (this.fileParser.isXMLFile(job.fileName)) {
                            // Update the XML content for each invoice
                            xmlObject = await this.fileParser.writeSchedulerResponseXML(xmlObject, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice, job.originalPayloadMapper);
                        } else {
                            job.content = await this.fileParser.writeSchedulerResponse(job.content, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice, job.fileName);
                        }
                    } catch (e) {
                        console.info(`JOB[${job.jobId}][ONGOING] checkMoveOutBound`, invoice.eInvoiceNo, e);
                    }
                }

                if (this.fileParser.isXMLFile(job.fileName)) {
                    const builder = new Builder();
                    const updatedXml = builder.buildObject(xmlObject);
                    job.content = Buffer.from(updatedXml);
                }

                await this.storageService.uploadBuffer(job.content, processingPath);
                setImmediate(async () => {
                    await this.moveFileToOutbound(job);
                });
                console.info(`JOB[${job.jobId}][Success] checkMoveOutBound`);
            }
        } catch (e) {
            console.error(`JOB[${job.jobId}][Error] checkMoveOutBound `, e);
        }
    }


    async moveFileToProcessing(jobData: JobData) {
        console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] move file to processing`, jobData);
        try {
            const toPath = `${jobData.processingPath}/${jobData.time}-${jobData.fileName}`;
            if (jobData.backupPath) {
                const backupPath = `${jobData.backupPath}/${jobData.time}-${jobData.fileName}`;
                await this.storageService.uploadBuffer(jobData.content, backupPath);
            }
            console.log("to path", toPath);
            const updatedContent = await this.fileParser.updateFile(jobData);
            jobData.content = updatedContent;

            await this.storageService.uploadBuffer(jobData.content, toPath);
            await this.storageService.deleteFile(`${jobData.inboundPath}/${jobData.fileName}`);
            console.info(`JOB[${jobData.jobId}][Success] moveFileToProcessing`);
        } catch (e) {
            console.error(`JOB[${jobData.jobId}][Error] moveFileToProcessing `, e);
        }
    }

    async moveFileToOutbound({
        outboundPath,
        time,
        fileName,
        processingPath,
        jobId
    }) {
        try {
            const toPath = `${outboundPath}/${time}-${fileName}`;
            const fromPath = `${processingPath}/${time}-${fileName}`;
            const content = await this.storageService.downloadFileAsBuffer(fromPath) as Buffer;
            await this.storageService.uploadBuffer(content, toPath);
            await this.storageService.deleteFile(fromPath);
            console.info(`JOB[${jobId}][Success] moveFileToOutbound`);
        } catch (error) {
            console.error(`JOB[${jobId}][Error] moveFileToOutbound `, error);
        }
    }


    // async schedulerMoveFileToOutbound(
    //     fileName: string,
    //     processingPath: string,
    //     outboundPath: string,
    //     outboundClientPath: string = "",

    // ) {
    //     try {
    //         let allCompleted = true;
    //         const toPath = `${outboundPath}/${fileName}`;
    //         const clientOutboundPath = `${outboundClientPath}/${fileName}`;
    //         const fromPath = `${processingPath}/${fileName}`;
    //         const stats = await this.storageService.getFileStats(fromPath);
    //         const now = new Date().getTime();
    //         const lastModified = stats["modifyTime"];

    //         // Calculate the time difference
    //         const timeDifference = now - lastModified;
    //         const tenMinutesInMilliseconds = 10 * 60 * 1000;

    //         if (timeDifference <= tenMinutesInMilliseconds) {
    //             return;
    //         }
    //         const content = await this.storageService.downloadFileAsBuffer(fromPath) as Buffer;

    //         let xmlObject;
    //         if (this.fileParser.isXMLFile(fileName)) {
    //             const xmlContent = content.toString('utf-8');
    //             xmlObject = await parseStringPromise(xmlContent, { explicitArray: false });
    //         }

    //         const invoicesInfos = await this.fileParser.shouldMove(content, fileName);

    //         let updatedContent = content;

    //         const currentInvoices = invoicesInfos
    //             .filter(({ eInvoiceNo, eInvoiceDate, companyCode }) => eInvoiceNo && eInvoiceDate && companyCode)
    //             .map(({ eInvoiceNo, eInvoiceDate, companyCode }) => {
    //                 let year = dayjs(eInvoiceDate).year();
    //                 return `${eInvoiceNo}-${year}-${companyCode}`;
    //             });

    //         const invoices = await this.auditTrailService.getInvoicesStatus(currentInvoices);
    //         invoices.forEach((invoice) => {
    //             if (!this.isInvoiceCompleted(invoice.eInvoiceStatus)) {
    //                 allCompleted = false;
    //             }
    //         });

    //         console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${fileName}][ONGOING] schedulerMoveFileToOutbound [${allCompleted}]`, currentInvoices,);
    //         if (allCompleted) {
    //             for (let invoice of invoices) {
    //                 try {
    //                     if (this.fileParser.isXMLFile(fileName)) {
    //                         xmlObject = await this.fileParser.writeSchedulerResponseXML(xmlObject, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice);
    //                     } else {
    //                         updatedContent = await this.fileParser.writeSchedulerResponse(updatedContent, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice, fileName);
    //                     }

    //                 } catch (e) {
    //                     console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${fileName}][ONGOING] schedulerMoveFileToOutbound`, invoice.eInvoiceNo, e);
    //                 }
    //             }

    //             if (this.fileParser.isXMLFile(fileName)) {
    //                 const builder = new Builder();
    //                 const updatedXml = builder.buildObject(xmlObject);
    //                 updatedContent = Buffer.from(updatedXml);
    //             }

    //             await this.storageService.uploadBuffer(updatedContent, toPath);
    //             if (this.sftpClientService)
    //                 await this.sftpClientService.uploadSftpBuffer(updatedContent, clientOutboundPath);
    //             await this.storageService.deleteFile(fromPath);
    //             console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${fileName}][Success] schedulerMoveFileToOutbound`);
    //         }
    //     } catch (error) {
    //         console.error(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${fileName}][Error] schedulerMoveFileToOutbound `, error);
    //     }
    // }

    async saveLog(jobData: JobData) {
        try {
            await this.storageService.ensureDirectoryExists(jobData.logsPath);
            const logFile = `${jobData.logsPath}/${jobData.time}-${jobData.fileName}-logs.txt`;
            let logContent = Buffer.from('');
            try {
                if (await this.storageService.exists(logFile)) {
                    logContent = await this.storageService.downloadFileAsBuffer(logFile) as Buffer;
                }
            } catch (e) { console.log("Log File Not Found") }
            const updatedLog = Buffer.concat([logContent.length > 0 ? Buffer.from(logContent) : Buffer.from(''), Buffer.from('\n' + jobData.logs)]);
            await this.storageService.uploadBuffer(Buffer.from(updatedLog), logFile);
            console.info(`JOB[${jobData.jobId}][Success] saveLog`, jobData.logs)
            jobData.logs = '';
        } catch (error) {
            console.error(`JOB[${jobData.jobId}][Error] saveLog `, error);
        }
    }



    areBuffersEqual(buffer1, buffer2) {
        if (buffer1.length !== buffer2.length) {
            return false;
        }

        for (let i = 0; i < buffer1.length; i++) {
            if (buffer1[i] !== buffer2[i]) {
                return false;
            }
        }

        return true;
    }



    async ExcelDateToJSDate(serial) {

        if (serial instanceof Date) {
            var date = new Date(serial),
                mnth = ("0" + (date.getMonth() + 1)).slice(-2),
                day = ("0" + date.getDate()).slice(-2);
            return [date.getFullYear(), mnth, day].join("-");
        } else {
            var utc_days = Math.floor(Number(serial) - 25569);
            var utc_value = utc_days * 86400;
            var date_info = new Date(utc_value * 1000);
            return [date_info.getFullYear(), date_info.getMonth() + 1, date_info.getDate()].join("-");
        }

    }

    convertDate(str) {
        var date = new Date(str),
            mnth = ("0" + (date.getMonth() + 1)).slice(-2),
            day = ("0" + date.getDate()).slice(-2);
        return [date.getFullYear(), mnth, day].join("-");
    }

    async validateAndCreateInvoiceTemplate(dto: CreateInvoiceDto, jobData: JobData) {
        try {

            const errors = await validate(dto);
            // console.log('after validation', dto);
            if (errors.length < 1) {

                try {
                    // console.log('===================================');
                    // console.log(invoiceCustomChecking)
                    // return invoiceCustomChecking;
                    dto.source = Source.UPLOAD;
                    const invoiceRo = await this.invoiceService.createInvoiceAndValidateWithIrbm(dto);
                    this.fileParser.addLog(`Successfully invoice created`, invoiceRo, jobData);
                    console.log('######## Successfully invoice created. Invoice ID:: ' + dto.eInvoiceNo);
                    // console.log('===================================');
                    //await this.moveFile(jobData);
                } catch (error) {
                    console.log('after validation ERROR', error);
                    if (error.validationErrors) {

                        this.fileParser.addLog(`Error creating invoice`, error.validationErrors, jobData);
                    } else {
                        this.fileParser.addLog(`Error creating invoice`, error, jobData);
                    }
                    //await this.moveFile(jobData);
                }
            } else {
                console.log('after validation error', errors);
                const exception = new ValidationException(errors);
                await this.auditTrailService.handleValidationExceptions(
                    exception,
                    {
                        body: dto,
                        url: '/invoice',
                        method: 'POST',
                        headers: {
                            'content-type': 'sftp'
                        }
                    }
                );
            }
        } catch (error) {
            if (error.validationErrors) {

                this.fileParser.addLog(`Error creating invoice`, error.validationErrors, jobData);
            } else {
                this.fileParser.addLog(`Error creating invoice`, error, jobData);
            }
            // await this.moveFile(jobData);
        }
    }

    async handleStatusUpdate(invoice: InvoiceEntity): Promise<void> {
        let jobData;
        try {
            jobData = invoice.sftpData as unknown as JobData;
            await this.checkMoveOutBound(jobData);
            console.info(`JOB[${jobData.jobId}][Success] handleStatusUpdate`);
        } catch (e) {
            console.error(`JOB[${jobData.jobId}][Error] handleStatusUpdate `, e);
        }
    }

    async processedFileMoveToOutbound(
        id,
        fileName,
        systemName,
        processingPath,
        outboundPath,
        clientOutboundPath,
        invoiceNumbers,
        originalPayloadMapper
    ) {
        try {
            const responseFileName = await this.utilsService.modifyResponseFileName(fileName);
            let allCompleted = true;
            const toPath = `${outboundPath}/${responseFileName}`;
            const fromPath = `${processingPath}/${systemName}`;
            // const stats = await this.storageService.getFileStats(fromPath);
            // const now = new Date().getTime();
            // const lastModified = stats["modifyTime"];

            // // Calculate the time difference
            // const timeDifference = now - lastModified;
            // const eightMinutesInMilliseconds = 8 * 60 * 1000;

            // if (timeDifference <= eightMinutesInMilliseconds) {
            //     return;
            // }
            let invoices = [];
            if (invoiceNumbers.length > 0) {
                invoices = await this.auditTrailService.getInvoicesStatus(invoiceNumbers);
                invoices.forEach((invoice) => {
                    if (!this.isInvoiceCompleted(invoice.eInvoiceStatus)) {
                        allCompleted = false;
                    }
                });
            }


            console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${systemName}][ONGOING] schedulerMoveFileToOutbound [${allCompleted}]`);
            if (allCompleted) {
                const content = await this.storageService.downloadFileAsBuffer(fromPath) as Buffer;
                let xmlObject;
                if (this.fileParser.isXMLFile(systemName)) {
                    const xmlContent = content.toString('utf-8');
                    xmlObject = await parseStringPromise(xmlContent, { explicitArray: false });
                }

                let updatedContent = content;
                if (invoices.length > 0) {
                    for (let invoice of invoices) {
                        try {
                            if (this.fileParser.isXMLFile(systemName)) {
                                xmlObject = await this.fileParser.writeSchedulerResponseXML(xmlObject, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice, originalPayloadMapper);
                            } else if (this.fileParser.isExcelOrCSVFile(systemName)) {
                                updatedContent = await this.fileParser.writeSchedulerResponse(updatedContent, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice, systemName);
                            } else throw new Error("Unsupported file type");

                        } catch (e) {
                            console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${systemName}][ONGOING] schedulerMoveFileToOutbound`, invoice.eInvoiceNo, e);
                        }
                    }
                }

                if (this.fileParser.isXMLFile(systemName)) {
                    const builder = new Builder();
                    const updatedXml = builder.buildObject(xmlObject);
                    updatedContent = Buffer.from(updatedXml);
                }

                await this.storageService.uploadBuffer(updatedContent, toPath);

                if (clientOutboundPath && this.sftpClientService) {
                    let remoteClientFilePath = `${clientOutboundPath}/${responseFileName}`;
                    await this.sftpClientService.uploadSftpBuffer(Buffer.from(updatedContent), remoteClientFilePath);
                    console.log('[${LOCK_RESOURCE.MOVETOOUTBOUND}] File also save to SFTP Clint location', remoteClientFilePath)
                }

                await this.storageService.deleteFile(fromPath);
                await this.sftpProcess.update({ id: id }, { movedToOutbound: true });
                console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${systemName}][Success] schedulerMoveFileToOutbound`);
            }

            console.info(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${systemName}][FINISHED] schedulerMoveFileToOutbound`);

        } catch (error) {
            console.error(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${systemName}][Error] schedulerMoveFileToOutbound `, error);
        }
    }
}

