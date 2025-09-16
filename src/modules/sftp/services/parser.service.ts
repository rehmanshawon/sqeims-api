import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import { SftpClientService } from "nest-sftp";
import { ConfigService } from "@nestjs/config";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import { FileParserService, JobData } from "src/modules/commons/invoice/services/file-parser.service";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { validate } from "class-validator";
import { Source } from "src/modules/commons/invoice/entities/enum/source.enum";
import { ValidationException } from "src/common/exceptions/validation.exception";
import { EInvoiceStatus } from "src/modules/commons/invoice/constants/e-invoice-status";
import { Workbook } from "exceljs";
import { Readable } from "stream";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import dayjs from "dayjs";
import { randomUUID } from "crypto";
import { ActionType } from "src/modules/commons/audit/constants/action-type";
import { Builder, parseStringPromise } from 'xml2js';
import { DataMappingService } from "src/modules/data_mapping/services/data_mapping.service";
// import { ModifySFTPFileProcessor } from "../processors/modify-sftp-file.processor";
@Injectable()
export class ParserService {
  constructor(
    private readonly sftpClient: SftpClientService,
    private readonly config: ConfigService,
    private readonly invoiceService: InvoiceService,
    private readonly auditTrailService: AuditTrailService,
    private readonly fileParser: FileParserService,
    private readonly dataMappingService: DataMappingService,
    // private modifySFTMProccessor: ModifySFTPFileProcessor,
  ) { }
  async parse(jobData: JobData) {
    try {

      jobData.content = await this.sftpClient.download(`${jobData.inboundPath}/${jobData.fileName}`) as Buffer;
      const { jobId, inboundPath, outboundPath, logsPath, processingPath, backupPath, archivePath, client, fileName, time } = jobData;
      this.fileParser.addLog(`Started parsing`, { jobId, inboundPath, outboundPath, logsPath, processingPath, backupPath, archivePath, client, fileName, time }, jobData);
      this.fileParser.addLog(`Path `, `${jobData.inboundPath}/${jobData.fileName}`, jobData);
      await this.moveFileToProcessing(jobData);
      const transformed = await this.fileParser.parseFile(jobData);
      const uniqueKeys = [];
      jobData.invoices.forEach((invoice) => {
        uniqueKeys.push(`${invoice.eInvoiceNo}-${invoice.year}-${invoice.companyCode}`);
      });
      jobData.uniqueKeys = uniqueKeys;
      for (const invoiceItem of transformed) {
        if (!invoiceItem?.eInvoiceNo || !invoiceItem?.companyCode || !invoiceItem?.eInvoiceDate || !invoiceItem?.invoiceType) {
          console.info(`JOB[${jobData.jobId}][Failed] parse. Invoice Don't Have minium information.`);
          this.fileParser.addLog(`Invoice Don't Have minium information`, invoiceItem, jobData);
          return;
        }
        await this.invoiceService.createOriginalPayload(invoiceItem, Source.SFTP, `${jobData.inboundPath}/${jobData.fileName}`)
        // await this.validateAndCreateInvoice(invoiceItem, jobData);
      }
      await this.checkMoveOutBound(jobData);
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
      const ins = `${new Date().getTime()}-${randomUUID()}`;
      // await this.modifySFTMProccessor.modifySFTPFile(ins);
      if (!job.content) {
        job.content = await this.sftpClient.download(processingPath) as Buffer;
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
              // job.content = await this.fileParser.writeSchedulerResponse(job.content, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice);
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

        await this.sftpClient.upload(job.content, processingPath);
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
    try {
      const toPath = `${jobData.processingPath}/${jobData.time}-${jobData.fileName}`;
      if (jobData.backupPath) {
        const backupPath = `${jobData.backupPath}/${jobData.time}-${jobData.fileName}`;
        await this.sftpClient.upload(jobData.content, backupPath);
      }
      const updatedContent = await this.fileParser.updateFile(jobData);
      jobData.content = updatedContent;

      await this.sftpClient.upload(jobData.content, toPath);
      await this.sftpClient.delete(`${jobData.inboundPath}/${jobData.fileName}`);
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
      const content = await this.sftpClient.download(fromPath) as Buffer;
      await this.sftpClient.upload(content, toPath);
      await this.sftpClient.delete(fromPath);
      console.info(`JOB[${jobId}][Success] moveFileToOutbound`);
    } catch (error) {
      console.error(`JOB[${jobId}][Error] moveFileToOutbound `, error);
    }
  }

  async schedulerMoveFileToOutbound(
    fileName,
    processingPath,
    outboundPath,
    originalPayloadMapper
  ) {
    try {
      let allCompleted = true;
      const toPath = `${outboundPath}/${fileName}`;
      const fromPath = `${processingPath}/${fileName}`;
      const stats = await this.sftpClient.stat(fromPath);
      const now = new Date().getTime();
      const lastModified = stats.modifyTime;

      // Calculate the time difference
      const timeDifference = now - lastModified;
      const tenMinutesInMilliseconds = 10 * 60 * 1000;

      if (timeDifference <= tenMinutesInMilliseconds) {
        return;
      }
      const content = await this.sftpClient.download(fromPath) as Buffer;

      let xmlObject;
      if (this.fileParser.isXMLFile(fileName)) {
        const xmlContent = content.toString('utf-8');
        xmlObject = await parseStringPromise(xmlContent, { explicitArray: false });
      }

      const invoicesInfos = await this.fileParser.shouldMove(content, fileName, originalPayloadMapper);

      let updatedContent = content;
      
      const currentInvoices = invoicesInfos
        .filter(({ eInvoiceNo, eInvoiceDate, companyCode }) => eInvoiceNo && eInvoiceDate && companyCode)
        .map(({ eInvoiceNo, eInvoiceDate, companyCode }) => {
          let year = dayjs(eInvoiceDate).year();
          return `${eInvoiceNo}-${year}-${companyCode}`;
        });

      const invoices = await this.auditTrailService.getInvoicesStatus(currentInvoices);
      invoices.forEach((invoice) => {
        if (!this.isInvoiceCompleted(invoice.eInvoiceStatus)) {
          allCompleted = false;
        }
      });

      console.info(`[MOVE][${fileName}][ONGOING] schedulerMoveFileToOutbound [${allCompleted}]`, currentInvoices,);
      if (allCompleted) {
        for (let invoice of invoices) {
          try {
            if (this.fileParser.isXMLFile(fileName)) {
              xmlObject = await this.fileParser.writeSchedulerResponseXML(xmlObject, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice, originalPayloadMapper);
            } else {
              // updatedContent = await this.fileParser.writeSchedulerResponse(updatedContent, invoice.eInvoiceNo, invoice.eInvoiceStatus, invoice);
            }

          } catch (e) {
            console.info(`[MOVE][${fileName}][ONGOING] schedulerMoveFileToOutbound`, invoice.eInvoiceNo, e);
          }
        }

        if (this.fileParser.isXMLFile(fileName)) {
          const builder = new Builder();
          const updatedXml = builder.buildObject(xmlObject);
          updatedContent = Buffer.from(updatedXml);
        }

        await this.sftpClient.upload(updatedContent, toPath);
        await this.sftpClient.delete(fromPath);
        console.info(`[MOVE][${fileName}][Success] schedulerMoveFileToOutbound`);
      }
    } catch (error) {
      console.error(`[MOVE][${fileName}][Error] schedulerMoveFileToOutbound `, error);
    }
  }

  async saveLog(jobData: JobData) {
    try {
      await this.ensureDirectoryExists(jobData.logsPath);
      const logFile = `${jobData.logsPath}/${jobData.time}-${jobData.fileName}-logs.txt`;
      let logContent = Buffer.from('');
      try {
        logContent = await this.sftpClient.download(logFile) as Buffer;
      } catch (e) { console.log({ e }) }
      const updatedLog = Buffer.concat([logContent.length > 0 ? Buffer.from(logContent) : Buffer.from(''), Buffer.from('\n' + jobData.logs)]);
      await this.sftpClient.upload(Buffer.from(updatedLog), logFile);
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

  async ensureDirectoryExists(remotePath: string): Promise<void> {
    try {
      const client = await this.sftpClient.client();
      const directories = remotePath.split('/').filter(dir => dir.length > 0);
      let currentPath = '';

      for (const dir of directories) {
        currentPath += `/${dir}`;
        try {
          await client.stat(currentPath);
        } catch (error) {
          if ([2, 'ENOENT'].includes(error.code)) { // No such file or directory
            await client.mkdir(currentPath);
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      console.error('Error ensuring directory exists:', error);
      // throw error;
    }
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
}
