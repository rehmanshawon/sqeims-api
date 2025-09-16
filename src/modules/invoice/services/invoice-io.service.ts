import { InjectQueue } from "@nestjs/bull";
import { BadRequestException, Injectable, OnModuleInit, Inject, forwardRef, Optional } from "@nestjs/common";
import { Queue } from "bull";
import { ConfigService } from "@nestjs/config";
import { randomInt } from "crypto";
import { LockService } from "src/modules/commons/invoice/schedulers/lock.service";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";
import { InjectRepository } from "@nestjs/typeorm";
import DepartmentEntity from "src/modules/commons/department/entities/department.entity";
import { DataSource, Repository } from "typeorm";
import dayjs from "dayjs";
import { SftpFile, STORAGE_SERVICE, StorageService } from "src/modules/storage_adapter/storage.interface";
import * as path from "path";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import { Workbook } from "exceljs";
import { parseStringPromise } from "xml2js";
import { BuyerDto } from "src/modules/commons/invoice/dto/buyer.dto";
import { PartyIdentificationType } from "src/common/constants/party-type";
import { SupplierDto } from "src/modules/commons/invoice/dto/supplier.dto";
import { InvoiceDetailsDto } from "src/modules/commons/invoice/dto/invoice-details.dto";
import { InvoiceType, fileNameByInvoiceTypeAndEInvoiceNo } from "src/modules/commons/invoice/constants/invoice-type";
import { ErrorUtils } from "src/modules/commons/utils/error-utils";
import { DepartmentService } from "src/modules/commons/department/services/department.service";
import { PdfInvoiceService } from "./pdf-invoice.service";
import { InvoiceParser } from "./invoice-parser.service";
import { SftpProcess } from "src/modules/sftp/entities/sftp-process.entity";
import { SFTPClientService } from "src/modules/sftp_client/services/sftpclient.service";
import { QUEUE_SFTP_INVOICE, QUEUE_MOVE_TO_OUTBOUND, QUEUE_MOVE_TO_OUTBOUND_JSON, QUEUE_MOVE_TO_OUTBOUND_PDF } from "src/modules/queue/constants/scheduler.constants";
import { UtilsService } from "src/shared/services/utils.service";
import { EInvoiceStatus } from "src/modules/commons/invoice/constants/e-invoice-status";
import { CommonUtility } from "src/modules/commons/invoice/utils/common.utility";
import { LoggerService } from "../../../shared/services/logger.service";
import { SettingService } from "src/modules/commons/setting/services/setting.service";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import nodemailer from 'nodemailer';
import { EmailProcessor } from "src/modules/commons/invoice/processors/email.processor";
@Injectable()
export class InvoiceIO {
    constructor(
        @Inject(STORAGE_SERVICE) private readonly storageService: StorageService,
        @InjectQueue(QUEUE_SFTP_INVOICE) private queue: Queue,
        private readonly config: ConfigService,
        private readonly lockService: LockService,
        private readonly departmentService: DepartmentService,
        private readonly pdfInvoiceService: PdfInvoiceService,
        @InjectRepository(DepartmentEntity)
        private readonly departmentRepository: Repository<DepartmentEntity>,
        private readonly dataSource: DataSource,
        @Inject(forwardRef(() => InvoiceParser)) private readonly parserService: InvoiceParser,
        private readonly invoiceService: InvoiceService,
        @InjectRepository(AuditTrailMasterEntity)
        private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
        @InjectRepository(SftpProcess)
        private readonly sftpProcess: Repository<SftpProcess>,
        @InjectQueue(QUEUE_MOVE_TO_OUTBOUND) private outboundQueue: Queue,
        @Optional() private readonly sftpClientService: SFTPClientService,
        @InjectQueue(QUEUE_MOVE_TO_OUTBOUND_PDF) private outboundPDFQueue: Queue,
        @InjectQueue(QUEUE_MOVE_TO_OUTBOUND_JSON) private outboundJsonQueue: Queue,
        private readonly utilsService: UtilsService,
        private readonly loggerService: LoggerService,
        private readonly settingService: SettingService,
        private readonly auditTrailService: AuditTrailService,
        private readonly emailProcessor: EmailProcessor,

    ) { }



    async getInvoices(schedulerId: string, isInbound: boolean, ENV: string) {
        const invoices: { invoice: SftpFile; department: any }[] = [];
        const departments = await this.departmentRepository.find({
            relations: [
                'country',
                'state',
                'city',
            ],
        });
        await departments.reduce(async (promise, department) => {
            await promise;
            if (!department.inbound) {
                return;
            }
            try {
                const clientInvoices = await this.storageService.listFiles(isInbound ? department.inbound : department.processing);

                await clientInvoices.reduce(async (promise, invoice) => {
                    await promise;
                    const isValidName = invoice.name && !invoice.name.startsWith('.');
                    const isNotEmpty = invoice.size && invoice.size > 0;

                    if (isValidName && isNotEmpty) {
                        if (ENV === 'azure' && invoice.type === 'BlockBlob') {
                            invoices.push({ invoice, department });
                        } else if (ENV === 'sftp' && invoice.type === '-') {
                            invoices.push({ invoice, department });
                        }
                    }
                }, Promise.resolve());

                console.log(`[${LOCK_RESOURCE.SFTP}] [${ENV}] [${schedulerId}] [${department.name}] Number of files [${clientInvoices.length}]`);
            } catch (error) {
                console.error(`[${LOCK_RESOURCE.SFTP}] [${ENV}] [${schedulerId}] [Error processing ${department.name}]`, error);
            }
        }, Promise.resolve());

        return invoices;
    }


    // async moveFromProcessingToOutbound(schedulerId: string) {
    //     try {
    //         if (await this.lockService.acquireLock(LOCK_RESOURCE.MOVETOOUTBOUND, schedulerId)) {
    //             const invoices = await this.getInvoices(schedulerId, false, "");
    //             let length = invoices.length;
    //             if (length === 0) {
    //                 await this.lockService.releaseLock(LOCK_RESOURCE.MOVETOOUTBOUND, schedulerId);
    //                 return;
    //             }
    //             invoices.forEach((async ({ invoice, department }): Promise<void> => {
    //                 setImmediate(async () => {
    //                     try {
    //                         await this.parserService.schedulerMoveFileToOutbound(
    //                             invoice.name,
    //                             department.processing,
    //                             department.outbound,
    //                         )
    //                     } catch (error) {
    //                         console.error(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${schedulerId}] [Error] `, error);
    //                     } finally {
    //                         length--;
    //                         if (length === 0) {
    //                             await this.lockService.releaseLock(LOCK_RESOURCE.MOVETOOUTBOUND, schedulerId);
    //                         }
    //                     }
    //                 })
    //             }))
    //         }
    //     } catch (error) {
    //         console.error(`[${LOCK_RESOURCE.MOVETOOUTBOUND}][${schedulerId}] [Error] `, error);
    //     }
    // }



    async getFileNames(schedulerId: string, ENV: string) {
        try {
            const jobCount = await this.queue.getJobCounts()
            if (jobCount.active > 0 || jobCount.waiting > 0) {
                console.debug(`[${LOCK_RESOURCE.SFTP}] [${ENV}] [${schedulerId}] Cannot proceed There is job to be done `, jobCount);
                return;
            }


            // Retrieve rate limit settings and send warning if transaction count is over 80%
            const settingsJson = await this.settingService.get("application.settings.rate.limit");
            if (settingsJson) {
                const settings = typeof settingsJson === 'string' ? JSON.parse(settingsJson) : settingsJson;
                const { submissionPeriod, maxAllowedTransaction, notifyByEmail, clientEmail } = settings;

                if (notifyByEmail) {
                    // Use countBySubmissionPeriod to get current transaction count
                    const dateRangeDto = {
                        startDate: submissionPeriod.from,
                        endDate: submissionPeriod.to,
                    };
                    // Pass an empty user object if not needed (assuming UserDto can be empty or optional)
                    const currentCount = await this.auditTrailService.countInvoicesBySubmissionPeriod(dateRangeDto.startDate, dateRangeDto.endDate);

                    if (currentCount >= 0.8 * maxAllowedTransaction) {
                        const to = clientEmail;
                        const subject = 'Warning: High Transaction Volume';
                        const emailTemplate = (currentCount: number) => `
                            <!DOCTYPE html>
                            <html>
                            <head>
                            <meta charset="UTF-8">
                            <title>Warning: High Transaction Volume</title>
                            <style>
                                /* Inline styles to ensure compatibility across email clients */
                                body {
                                font-family: Arial, sans-serif;
                                margin: 0;
                                padding: 0;
                                background-color: #ffffff;
                                color: #333333;
                                }
                                .container {
                                width: 100%;
                                padding: 20px;
                                background-color: #ffffff;
                                }
                                .content {
                                max-width: 600px;
                                margin: 0 auto;
                                padding: 20px;
                                border: 1px solid #dddddd;
                                }
                                .logo-top, .logo-signature {
                                display: block;
                                }
                                .logo-top {
                                text-align: left;
                                margin-bottom: 20px;
                                }
                                .signature {
                                margin-top: 40px;
                                }
                            </style>
                            </head>
                            <body>
                            <div class="container">
                                <div class="content">
                                <!-- Top-left aligned logo -->
                                <div class="logo-top">
                                    <img src="https://smarteis-saas-frontend.azurewebsites.net/smarteis-logo.png" alt="SMARTelS Logo" width="150" style="display:block;">
                                </div>

                                <p>Greetings from SMARTelS,</p>

                                <p>We are reaching out to notify you that your subscription for SMARTelS has reached 80% of
                                its annual transaction limit. To ensure uninterrupted access to all platform features and
                                functionality, we encourage you to keep track of your remaining usage.</p>

                                <p>If you anticipate exceeding your current limit, you can easily upgrade your plan to meet
                                your growing business requirements. Our support team is here to assist you should you
                                have any questions or need further guidance.</p>

                                <p>If you have received this email in error, please contact us at <a href="mailto:systemadmin@smarteis.com">systemadmin@smarteis.com</a></p>

                                <p>Best regards,</p>

                                <div class="signature">
                                    <!-- Signature logo and team label -->
                                    <img src="https://smarteis-saas-frontend.azurewebsites.net/smarteis-logo.png" alt="SMARTelS Logo" width="150" class="logo-signature" style="display:block;">
                                    <p>team</p>
                                </div>
                                </div>
                            </div>
                            </body>
                            </html>
                            `;

                        // Prepare the email body using the HTML template
                        const emailBody = emailTemplate(currentCount);
                        await this.emailProcessor.sendEmailForCrossingTransactionLimit({ to, subject, emailBody });

                    }
                }

            }
            if (await this.lockService.acquireLock(LOCK_RESOURCE.SFTP, schedulerId)) {
                const invoices = await this.getInvoices(schedulerId, true, ENV);
                // console.log('invoices', invoices);
                let length = invoices.length;
                if (length === 0) {
                    await this.lockService.releaseLock(LOCK_RESOURCE.SFTP, schedulerId);
                    return;
                }
                invoices.forEach((async ({ invoice, department }): Promise<void> => {
                    setImmediate(async () => {
                        try {
                            const job = await this.queue.add(
                                {
                                    name: invoice.name,
                                    client: department.name,
                                    inbound: department.inbound,
                                    outbound: department.outbound,
                                    logs: department.logs,
                                    processing: department.processing,
                                    backup: department.backup,
                                    archive: department.archive,
                                    clientOutbound: department.clientOutbound,
                                    clientOutboundPdf: department.clientOutboundPdf,
                                    clientOutboundJson: department.clientOutboundJson,
                                    originalPayloadMapper: department.originalPayloadMapper,
                                    settings: department.settings,
                                    interface: ENV,
                                    department: department,
                                },
                                {
                                    delay: randomInt(1, 5) * 5,
                                    attempts: 5,
                                }
                            );
                            console.log(`[${LOCK_RESOURCE.SFTP}] [${ENV}] [${schedulerId}] [JOB] [${job.id}]`, job.data)
                        } catch (error) {
                            console.error(`[${LOCK_RESOURCE.SFTP}] [${ENV}] [${schedulerId}] [Error] `, error);
                        } finally {
                            length--;
                            if (length === 0) {
                                await this.lockService.releaseLock(LOCK_RESOURCE.SFTP, schedulerId);
                            }
                        }
                    })
                }))
            }
        } catch (error) {
            console.error(`[[${LOCK_RESOURCE.SFTP}] ${ENV}] [${schedulerId}] [Error] `, error);
        }
    }



    async archive(fileName: string, companyCode: string) {
        try {
            const department = await this.departmentRepository.findOne({
                where: { companyCode }
            })
            if (!department?.outbound || !department?.archive) {
                throw new BadRequestException("Wrong company code")
            }
            const fromPath = `${department.outbound}/${fileName}`;
            let destination;
            try {
                // const stat = await this.sftpClient.stat(fromPath) as Buffer;
                const stat = await this.storageService.getFileStats(fromPath);
                const date = dayjs(stat['modifyTime']).format('YYYY-MM-DD')
                //const content = await this.sftpClient.download(fromPath) as Buffer;
                const content = await this.storageService.downloadFileAsBuffer(fromPath) as Buffer;
                const toPath = `${department.archive}/${date}`;
                destination = `${toPath}/${fileName}`;
                await this.storageService.ensureDirectoryExists(toPath);
                // await this.sftpClient.upload(content, destination);
                // await this.sftpClient.delete(fromPath);
                await this.storageService.uploadBuffer(content, destination);
                await this.storageService.deleteFile(fromPath);
            } catch (e) {
                throw new BadRequestException("File not found")
            }
            console.info(`[ARCHIVE][${fileName}][${companyCode}][Success]`);
            return {
                statusCode: 200,
                message: `File is moved to archive date wise folder successfully ${destination}`
            };
        } catch (e) {
            console.info(`[ARCHIVE][${fileName}][${companyCode}][Error]`, e);
            return {
                statusCode: e?.response?.statusCode || e?.status || 400,
                message: e?.response?.message || e?.message || 'File is not found'
            };
        }
    }

    isDirectoryExist = async (remoteDirectory: string) => {
        try {
            await this.storageService.listFiles(remoteDirectory);
            return true;
        } catch (error) {
            return false;
        }
    }

    async moveResponseFile(fileName: string,) {
        try {
            const responseFileName = this.utilsService.modifyResponseFileName(fileName);
            const basePath = this.config.get('SSH_BASE_PATH');
            const fromDirectory = `${basePath}outbound/Response`;
            const toDirectory = `${basePath}outbound/Transported`;
            if (!await this.isDirectoryExist(fromDirectory) || !await this.isDirectoryExist(toDirectory)) {
                return {
                    status: 404,
                    message: `${fromDirectory} or ${toDirectory} Directory not found !`
                }
            }
            const fromPath = `${fromDirectory}/${responseFileName}`;
            const toPath = `${toDirectory}/${responseFileName}`;
            const isExistInFromPath = await this.storageService.exists(fromPath);
            const isExistInToPath = await this.storageService.exists(toPath);
            console.log(fromPath, isExistInFromPath)
            console.log(toPath, isExistInToPath)
            if (isExistInToPath) return { status: 409, message: 'file is already transported !' }
            else if (isExistInFromPath) {
                const fileBuffer = await this.storageService.downloadFileAsBuffer(fromPath) as Buffer;
                await this.storageService.uploadBuffer(fileBuffer, toPath);
                await this.storageService.deleteFile(fromPath);
                return { status: 200, message: 'File is transported Successfully !' }
            }
            else return { status: 404, message: `File is not exist in Directory ${fromDirectory} !` };
        } catch (error) {
            console.error(error);
        }
    }

    // async modifySFTPFile() {
    //     try {
    //         const departments = await this.departmentService.findAllByOutboundJsonPath();

    //         if (departments.length < 1) {
    //             console.log("Outbound Json Path is not found");
    //             return;
    //         }

    //         const departmentIds = departments?.map(department => department.id);
    //         const invoices = await this.invoiceService.findAllForOutboundJson(departmentIds);

    //         if (!invoices || invoices.length === 0) {
    //             console.log("No invoices found for outbound JSON.");
    //             return; // Exit early if there are no invoices
    //         }

    //         const IrbmUINs = invoices.map(invoice => invoice.IrbmUIN)
    //         console.log("invoices to outbound json :>", invoices.length);

    //         for (const invoice of invoices) {
    //             await this.convertIntoTextResponseOutboundJson(invoice);
    //         }

    //         await this.invoiceService.updateManyOutboundJsonStatusByIrbmUIN(IrbmUINs);

    //     } catch (error) {
    //         console.log("Error:", error);
    //     }
    // }

    async movedInvoice(invoices: CreateInvoiceDto[], file, department): Promise<any> {
        try {
            if (this.isExcelFile(file.name) || this.isCSVFile(file.name)) {
                await this.convertIntoExcelResponse(invoices, file, department)
            } else if (this.isXMLFile(file.name)) {
                await this.convertIntoTextResponse(invoices, department)
            }
        } catch (error) {
            console.log(error)
        }
    }
    async moveInvoice(invoices, toPath: string, toClientPath: string = ""): Promise<any> {
        const workbook = new Workbook();
        const worksheet = workbook.addWorksheet('Sheet1');
        const columns = Object.keys(invoices[0] || {}).map(key => ({
            header: key,
            key: key,
            width: 30
        }));

        worksheet.columns = columns;
        invoices?.map(item => {
            const row = worksheet.addRow(item);

            const qrCodeLinkCell = row.getCell('qrCodeLink');
            if (qrCodeLinkCell.value) {
                qrCodeLinkCell.value = {
                    text: qrCodeLinkCell.value as string,
                    hyperlink: qrCodeLinkCell.value as string
                };
                qrCodeLinkCell.font = { color: { argb: 'FF0000FF' } };
            }
        });


        try {
            const invoiceBuffer = await workbook.xlsx.writeBuffer();
            await this.storageService.uploadBuffer(invoiceBuffer as Buffer, toPath)
            if (toClientPath !== "" && this.sftpClientService) {
                await this.sftpClientService.uploadSftpBuffer(invoiceBuffer as Buffer, toClientPath);
            }
            console.log('Modified Invoice successfully uploaded')
        } catch (error) {
            console.log(error)
        }
    }

    async convertIntoExcelResponse(invoices, file, department): Promise<any> {
        let invoicesWithStatus = [];

        try {
            const promises = invoices.map(async (invoice) => {
                const { eInvoiceNo, ...rest } = invoice
                let formattedData = {
                    eInvoiceNo,
                    validatedDateTime: "",
                    IrbmUIN: "",
                    irbmStatus: "",
                    qrCodeLink: "",
                    eInvoiceStatus: "",
                    error: "",
                    ...rest
                }

                const isValidatedInvoice = await this.invoiceService.findByEInvoiceNo(invoice.eInvoiceNo)

                if (isValidatedInvoice && isValidatedInvoice.eInvoiceStatus === 'validated') {
                    formattedData.eInvoiceNo = isValidatedInvoice.eInvoiceNo ?? "";
                    formattedData.validatedDateTime = isValidatedInvoice.validatedDateTime.toString() ?? "";
                    formattedData.IrbmUIN = isValidatedInvoice.IrbmUIN ?? "";
                    formattedData.irbmStatus = isValidatedInvoice.irbmStatus ?? "";
                    formattedData.qrCodeLink = isValidatedInvoice.qrCodeLink ?? "";
                    formattedData.eInvoiceStatus = isValidatedInvoice.eInvoiceStatus ?? ""
                } else {
                    const auditDetails = await this.auditTrailMasterRepository
                        .createQueryBuilder('atm')
                        .leftJoinAndSelect("atm.lastAuditTrailDetail", "auditTrailDetails")
                        .where('atm.eInvoiceNo = :eInvoiceNo', { eInvoiceNo: invoice.eInvoiceNo })
                        .getOne();
                    formattedData.eInvoiceNo = invoice.eInvoiceNo ?? "";
                    formattedData.error = auditDetails?.lastAuditTrailDetail?.validationError ?? "";
                    formattedData.eInvoiceStatus = auditDetails?.lastAuditTrailDetail?.validationStatus ?? "";
                }
                invoicesWithStatus.push(formattedData)
            })

            await Promise.all(promises)
            const toPath = `${department?.outboundJson}/${file.name}`;
            let toClientPath = "";
            if (department?.clientJson !== "") {
                toClientPath = `${department?.clientOutboundJson}/${file.name}`;
            }

            const workbook = new Workbook();
            const worksheet = workbook.addWorksheet('Sheet1');
            const columns = Object.keys(invoicesWithStatus[0] || {}).map(key => ({
                header: key,
                key: key,
                width: 30
            }));

            worksheet.columns = columns;
            invoicesWithStatus?.map(item => {
                worksheet.addRow(item);
            });


            const invoiceBuffer = await workbook.xlsx.writeBuffer();
            await this.storageService.uploadBuffer(invoiceBuffer as Buffer, toPath);
            if (toClientPath !== "" && this.sftpClientService) {
                await this.sftpClientService.uploadSftpBuffer(invoiceBuffer as Buffer, toClientPath);
            }
            console.log(`excel response file successfully added to path: ${toPath}`)
        } catch (error) {
            console.log(error)
        }
    }

    async convertIntoTextResponse(invoices, department): Promise<any> {
        const invoiceWithStatus = {};

        const promises = invoices.map(async (invoice) => {
            if (!invoice.eInvoiceNo) return;

            if (!invoiceWithStatus[invoice.eInvoiceNo]) {
                const invoiceDeatils = await this.invoiceService.findByEInvoiceNo(
                    invoice.eInvoiceNo,
                );

                if (!invoiceDeatils) {
                    console.log(`No invoice with this eInvoiceNo: ${invoice.eInvoiceNo}`);
                    return;
                }

                if (invoiceDeatils.eInvoiceStatus === "validated") {
                    invoiceWithStatus[invoice.eInvoiceNo] = {
                        eInvoiceStatus: invoiceDeatils.eInvoiceStatus ?? "",
                        UUID: invoiceDeatils.uuid ?? "",
                        "Date&TimeOfValidation":
                            invoiceDeatils?.validatedDateTime?.toString() ?? "",
                        QrCodeLink: invoiceDeatils.qrCodeLink ?? "",
                        eInvoiceNumber: invoiceDeatils.eInvoiceNo ?? "",
                        eInvoiceDate: invoiceDeatils.eInvoiceDate ?? "",
                        eInvoiceTime: invoiceDeatils.eInvoiceTime ?? "",
                        message: "Successfully Validated invoice by IRBM.",
                    };

                    const data = JSON.stringify(
                        invoiceWithStatus[invoice.eInvoiceNo],
                        null,
                        2,
                    );
                    const fileName = fileNameByInvoiceTypeAndEInvoiceNo(invoiceDeatils?.eInvoiceNo, invoiceDeatils?.invoiceType?.invoiceTypeCode)
                    const toPath = `${department?.outboundJson}/${fileName}.txt`;
                    let toClientPath = "";
                    if (department?.clientJson !== "") {
                        toClientPath = `${department?.clientOutboundJson}/${fileName}.txt`;
                    }

                    await this.storageService.uploadBuffer(Buffer.from(data) as Buffer, toPath);
                    if (toClientPath !== "" && this.sftpClientService) {
                        await this.sftpClientService.uploadSftpBuffer(Buffer.from(data) as Buffer, toClientPath);
                    }
                    this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- The JSON report ${fileName} is generated successfully`)
                    console.log(`Text response file successfully added to path: ${toPath}`);

                }
            }
        });

        try {
            await Promise.all(promises);
        } catch (error) {
            console.error(`Error to add response: ${error}`);
        }
    }





    isExcelFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext === ".xlsx" || ext === ".xls";
    }

    isCSVFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext === ".csv";
    }

    isXMLFile(filePath) {
        const ext = path.extname(filePath).toLowerCase();
        return ext === ".xml";
    }

    async parseCsv(invoice: Buffer): Promise<any> {
        const workbook = new Workbook();
        const worksheet = workbook.addWorksheet("Sheet1");

        const records = [];
        invoice
            .toString("utf-8")
            .split(/\r?\n/)
            .forEach((line) => {
                if (line.trim() !== "") {
                    records.push(line.split(","));
                }
            });

        records.forEach((record) => {
            worksheet.addRow(record);
        });
        return this.parseWorkSheet(worksheet);
    }

    async parseExcel(invoice: Buffer): Promise<any> {
        const workbook = new Workbook();
        await workbook.xlsx.load(invoice);
        const worksheet = workbook.getWorksheet(1);
        const data = await this.parseWorkSheet(worksheet);
        return data;
    }

    async parseXml(invoice: Buffer): Promise<CreateInvoiceDto[]> {
        const xmlContent = invoice.toString("utf-8");
        const jsonData = await parseStringPromise(xmlContent, {
            explicitArray: false,
        });
        return this.parseXmlSheet(jsonData);
    }
    async parseWorkSheet(worksheet): Promise<CreateInvoiceDto[]> {
        const processedInvoice = [];
        const keyData = {};

        if (worksheet) {
            const rows = [];

            worksheet.eachRow({ includeEmpty: true }, (row, rowNumber) => {
                rows.push({ row, rowNumber });
            });

            for (const { row, rowNumber } of rows) {
                const rowData = {} as any;

                if (rowNumber === 1) {
                    row.eachCell((cell, colNumber) => {
                        keyData[colNumber] = cell.value;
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
                    processedInvoice.push(rowData);
                }
            }
            return processedInvoice;
        }
    }


    async parseXmlBuyerDetails(jsonData: any): Promise<BuyerDto> {
        const data: BuyerDto = new BuyerDto();
        data.name = jsonData?.Shipment?.SupplierCode || "";
        data.tin = jsonData?.AXIdentifier?.Customer?.RegistrationNumberSet?.RegistrationNumber?.find((value: { Type: string; }) => value.Type === "TIN")?.Value || "";
        data.registrationNo = jsonData?.AXIdentifier?.Customer?.RegistrationNumberSet?.RegistrationNumber?.find((value: { Type: string; }) => value.Type === "ROC")?.Value || "";
        data.addressLine1 = jsonData?.AXIdentifier?.Customer?.Address || "";
        data.city = jsonData?.AXIdentifier?.Customer?.City || "";
        data.state = jsonData?.AXIdentifier?.Customer?.State || "";
        data.country = (jsonData?.AXIdentifier?.Customer?.Country && jsonData.AXIdentifier.Customer.Country.length < 3)
            ? jsonData.AXIdentifier.Customer.Country
            : "MYS";
        data.contactNumber = jsonData?.Operator?.ContactNumber || "NA";
        data.partyIdentificationType = PartyIdentificationType.BUSINESS;
        data.postCode = "00000";
        data.email = jsonData?.Operator?.OperatorEmail;

        return data;
    }

    async parseXmlSupplierDetails(jsonData: any): Promise<SupplierDto> {
        const data: SupplierDto = new SupplierDto();
        data.name = jsonData?.SupplierName || "";
        data.addressLine1 = jsonData?.SupplierAddressLine || "";
        data.tin = jsonData?.SupplierTin || "";
        data.registrationNo = jsonData?.SupplierIdentificationNumber || "";
        data.msicCode = jsonData?.SupplierMsicCode || "";
        data.businessActivityDescription = jsonData?.SupplierBusinessActivityDescription || "";
        data.city = jsonData?.SupplierAddressCityName || "";
        data.postCode = "00000";
        data.state = jsonData?.SupplierAddressState || "";
        data.contactNumber = jsonData?.SupplierContactNumber || "";
        data.country = (jsonData?.AXIdentifier?.Customer?.Country && jsonData?.AXIdentifier?.Customer?.Country?.length < 3)
            ? jsonData?.AXIdentifier?.Customer?.Country
            : "MYS";
        data.partyIdentificationType = PartyIdentificationType.BUSINESS;

        return data;
    }

    async parseXmlInvoiceData(jsonData: any): Promise<InvoiceDetailsDto[]> {
        const invoiceData: InvoiceDetailsDto[] = [];

        let chargeLineInfo: any;
        if (Array.isArray(jsonData?.ChargeLineSet?.ChargeLine)) {
            chargeLineInfo = jsonData?.ChargeLineSet?.ChargeLine;
        } else {
            chargeLineInfo = [jsonData?.ChargeLineSet?.ChargeLine];
        }

        for (const item of chargeLineInfo) {
            const data: InvoiceDetailsDto = new InvoiceDetailsDto();

            const invoiceTaxData = [];
            const invoiceTaxObject: any = {};
            data.classification = '002';
            data.productDescription = item?.Description || "";
            data.unitPrice = Number(item?.LocalAmount) || 1;
            data.quantity = 1;
            data.taxAmount = Number(item?.VATAmount) || 0;
            invoiceTaxObject.taxType = item?.TaxCode;
            invoiceTaxObject.amount = Number(item?.VATAmount);
            invoiceTaxData.push(invoiceTaxObject);
            data.subTotal = Number(item?.ForeignAmount) || 0;
            data.lineTotalExcludingTax = Number(item?.ForeignAmount) || 0;
            data.taxAmountDetails = invoiceTaxData;

            invoiceData.push(data);
        }

        return invoiceData;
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

    async parseXmlSheet(jsonData: any): Promise<CreateInvoiceDto[]> {
        const transformedDatas: CreateInvoiceDto[] = [];
        let voucherData = jsonData?.Company?.VoucherSet?.Voucher;
        let processedVoucherData;
        if (Array.isArray(voucherData)) {
            processedVoucherData = voucherData;
        } else {
            processedVoucherData = [voucherData];
        }
        for (const item of processedVoucherData) {
            const dto: CreateInvoiceDto = new CreateInvoiceDto();
            if (item?.Category !== "DBT") {

                try {

                    dto.eInvoiceNo = item?.ID || "";
                    dto.invoiceVersion = "1.1";
                    dto.invoicePurpose = "null";
                    dto.invoiceType = InvoiceType.INVOICE;
                    dto.originalInvRefNo = item?.ID || "";
                    dto.eInvoiceDate = item?.DocumentDate;
                    dto.eInvoiceTime = await this.convertToHHMMSSZ(item?.DocumentDateTime);
                    dto.invoiceCurrencyCode = item?.CurrencyCode;
                    dto.exchangeRate = item?.ExchangeRate || "0.000";
                    dto.roundingAmount = 0;
                    dto.issuerDigitalSignature = "null";
                    dto.totalExcludingTax = Number(item?.ForeignAmount);
                    dto.totalIncludingTax = Number(item?.ForeignAmount) + Number(item?.VATAmount);
                    dto.totalPayableAmount = Number(item?.ForeignAmount) + Number(item?.VATAmount);
                    dto.invoiceDetails = await this.parseXmlInvoiceData(item);
                    dto.buyerDetails = await this.parseXmlBuyerDetails(item);
                    dto.supplierDetails = await this.parseXmlSupplierDetails(item);

                    const supplierDetailsTin = dto?.supplierDetails?.tin;
                    const department = await this.dataSource.query("select * from department where TIN = '" + supplierDetailsTin + "'");

                    if (!department) {
                        ErrorUtils.throwNotFoundException("companyCode", "Company Code should be valid.");
                    } else {
                        for (const item of department) {
                            dto.companyCode = item?.companyCode;
                        }
                    }



                    transformedDatas.push(dto);

                } catch (error) {

                    transformedDatas.push(dto);
                }
            }
        }

        return transformedDatas;
    }

    async sendPdfSFTP() {
        try {
            const departments = await this.departmentService.findAllByPDFPath();

            if (departments.length < 1) {
                console.log("Outbound PDF Path is not found");
                return;
            }

            const departmentIds = departments?.map(department => department.id);
            const invoices = await this.invoiceService.findAllForPdf(departmentIds);
            const IrbmUINs = invoices.map(invoice => invoice.IrbmUIN)
            console.log("invoices to pdf :>", invoices.length);

            for (const invoice of invoices) {

                // console.log(invoice.uuid,"<---invoice.IrbmUIN :>", invoice.IrbmUIN);
                // const content = await this.pdfInvoiceService.generateMarkup(invoice.uuid);
                // const browser = await puppeteer.launch({ headless: true });
                // const page = await browser.newPage();
                // await page.setContent(content);
                // await page.setDefaultNavigationTimeout(0);
                // const pdfBuffer = await page.pdf({ format: 'A4' });
                // await browser.close();
                // const remoteFilePath = `${invoice?.department?.outboundPdf}/INV${invoice.IrbmUIN}.pdf`;
                // let remoteClientFilePath = "";
                // if (invoice?.department?.clientOutboundPdf !== "") { remoteClientFilePath = `${invoice?.department?.clientOutboundPdf}/INV${invoice.IrbmUIN}.pdf`; }


                // await this.storageService.uploadBuffer(pdfBuffer, remoteFilePath);
                // if (remoteClientFilePath !== "" && this.sftpClientService) {
                //     await this.sftpClientService.uploadSftpBuffer(pdfBuffer, remoteClientFilePath);
                // }
            }
            // await this.invoiceService.updateManyByIrbmUIN(IrbmUINs);
        } catch (error) {
            console.log("Error:", error);
        }
    }

    async addSFTPResponse() {
        try {
            const basePath = this.config.get("SSH_BASE_PATH");
            const clientBasePath = this.config.get("SSH_CLIENT_BASE_PATH");
            // const clients = await this.sftpClient.list(basePath);
            // clients.forEach(async (client) => {
            // if (client.type === "d") {
            try {
                const fromPath = `${basePath}inbound/Processed`;
                const invoices = await this.storageService.listFiles(fromPath);
                invoices.forEach(async (file): Promise<void> => {
                    let parsedData
                    const invoice = (await this.storageService.downloadFileAsBuffer(
                        `${fromPath}/${file.name}`,
                    )) as Buffer;
                    if (this.isExcelFile(file.name)) {
                        parsedData = await this.parseExcel(invoice);
                    } else if (this.isCSVFile(file.name)) {
                        parsedData = await this.parseCsv(invoice);
                    } else {
                        console.log('File is not in expected format')
                    }

                    if (parsedData?.processedInvoice && parsedData.processedInvoice.length > 0) {
                        await this.moveInvoice(parsedData.processedInvoice, `${basePath}outbound/Response/${file.name}`, `${clientBasePath}clientOutbound/Response/${file.name}`)
                        await this.storageService.deleteFile(`${fromPath}/${file.name}`);
                    } else {
                        console.log('Parsed Data does not have any invoice or some invoices is processing')
                    }

                });
            } catch (error) {
                console.error(error);
            }
            //   }
            // });
        } catch (error) {
            console.log("Error:", error);
        }
    }

    async moveFromProcessingToOutbound(schedulerId: string) {
        try {
            if (await this.lockService.acquireLock(LOCK_RESOURCE.MOVETOOUTBOUND, schedulerId)) {

                const now = new Date();
                const sftpProcess = await this.sftpProcess
                    .createQueryBuilder("sftp_process")
                    .where("movedToOutbound = 0 AND (nextHitTime < :now OR nextHitTime is NULL)", {
                        now
                    })
                    .getMany();

                console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] SftpProcess MoveToOutbound for :: `, sftpProcess?.length, sftpProcess, now);
                let length = sftpProcess?.length;
                if (length === 0) {
                    await this.lockService.releaseLock(LOCK_RESOURCE.MOVETOOUTBOUND, schedulerId);
                }
                sftpProcess.forEach(async (sftpProcess: SftpProcess) => {
                    let nextHitTime;
                    now.setMinutes(now.getMinutes() + 8);
                    nextHitTime = now;
                    await this.sftpProcess.update({ id: sftpProcess.id }, { nextHitTime, hitCount: sftpProcess.hitCount + 1 });

                    setImmediate(async () => {
                        try {

                            const processId = sftpProcess.id;
                            const existingJob = await this.outboundQueue.getJob(processId);

                            if (!existingJob) {

                                // Add the job to the queue with the specified ID
                                await this.outboundQueue.add(
                                    { id: sftpProcess.id, name: sftpProcess.name },
                                    { jobId: processId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });
                                console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] | Job added with ID: ${processId}`);
                            } else {
                                console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] | Job with ID ${processId.toString()} already exists.`);
                            }

                        } catch (error) {
                            console.error(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] Error from SftpProcess MoveToOutbound for:: `, error);
                        } finally {
                            length--;
                            if (length === 0) {
                                await this.lockService.releaseLock(LOCK_RESOURCE.MOVETOOUTBOUND, schedulerId);
                            }
                        }
                    })

                });

            }
        } catch (error) {
            console.error(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] [${schedulerId}] [Error] `, error);
        }
    }

    async saveInvoicePdfToSFTP(schedulerId: string) {
        try {
            if (await this.lockService.acquireLock(LOCK_RESOURCE.PDF, schedulerId)) {

                const departments = await this.departmentService.findAllByPDFPath();

                if (departments.length < 1) {
                    await this.lockService.releaseLock(LOCK_RESOURCE.PDF, schedulerId);
                    return;
                }

                const departmentIds = departments?.map(department => department.id);
                const invoices = await this.invoiceService.findAllForPdf(departmentIds);


                let length = invoices?.length;
                if (length === 0) {
                    await this.lockService.releaseLock(LOCK_RESOURCE.PDF, schedulerId);
                    return;
                }
                invoices.forEach(async (invoice) => {
                    // let nextHitDateTime = dayjs().add(3, 'minutes').toDate();
                    // await this.invoiceService.update(invoice.id, nextHitDateTime)

                    setImmediate(async () => {
                        try {
                            const processId = invoice.id;
                            const existingJob = await this.outboundPDFQueue.getJob(processId);

                            if (!existingJob) {

                                // Add the job to the queue with the specified ID
                                await this.outboundPDFQueue.add(
                                    { id: processId, invoice: invoice },
                                    { jobId: processId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });
                                this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- Pdf generation scheduler is initialized`)
                                console.log(`[${LOCK_RESOURCE.PDF}] | Job added with ID: ${processId}`);
                            } else {
                                console.log(`[${LOCK_RESOURCE.PDF}] | Job with ID ${processId.toString()} already exists.`);
                            }
                        } catch (error) {
                            console.error(`[${LOCK_RESOURCE.PDF}] |  Error from SftpProcess PDF for:: `, error);
                        } finally {
                            length--;
                            if (length === 0) {
                                await this.lockService.releaseLock(LOCK_RESOURCE.PDF, schedulerId);
                            }
                        }
                    })
                })

            }
        } catch (error) {
            console.error(`[${LOCK_RESOURCE.PDF}] | [${schedulerId}] [Error] `, error);
        }
    }
    async saveInvoiceJsonToSFTP(schedulerId: string) {
        try {
            if (await this.lockService.acquireLock(LOCK_RESOURCE.JSON, schedulerId)) {
                const departments = await this.departmentService.findAllByOutboundJsonPath();

                if (departments.length < 1) {
                    await this.lockService.releaseLock(LOCK_RESOURCE.JSON, schedulerId);
                    return;
                }

                const departmentIds = departments?.map(department => department.id);
                const invoices = await this.invoiceService.findAllForOutboundJson(departmentIds);


                let length = invoices?.length;
                if (length === 0) {
                    await this.lockService.releaseLock(LOCK_RESOURCE.JSON, schedulerId);
                    return;
                }
                invoices.forEach(async (invoice) => {
                    // let nextHitDateTime = dayjs().add(3, 'minutes').toDate();
                    // await this.invoiceService.update(invoice.id, nextHitDateTime)

                    setImmediate(async () => {
                        try {
                            const processId = invoice.id;
                            const existingJob = await this.outboundJsonQueue.getJob(processId);

                            if (!existingJob) {

                                // Add the job to the queue with the specified ID
                                await this.outboundJsonQueue.add(
                                    { id: processId, invoice: invoice },
                                    { jobId: processId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });
                                console.log(`[${LOCK_RESOURCE.JSON}] | Job added with ID: ${processId}. eInvoiceId: ${invoice.eInvoiceNo}`);
                                this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- JSON report generation scheduler is initialized`)
                            } else {
                                console.log(`[${LOCK_RESOURCE.JSON}] | Job with ID ${processId.toString()} already exists.`);
                            }
                        } catch (error) {
                            console.error(`[${LOCK_RESOURCE.JSON}] | Error from SftpProcess JSON for:: `, error);
                        } finally {
                            length--;
                            if (length === 0) {
                                await this.lockService.releaseLock(LOCK_RESOURCE.JSON, schedulerId);
                            }
                        }
                    })
                })

            }
        } catch (error) {
            console.error(`[${LOCK_RESOURCE.JSON}] | [${schedulerId}] [Error] `, error);
        }
    }



    async createPDFAndSaveToOutbound(invoice: any) {
        try {
            // const content = await this.pdfInvoiceService.generateMarkup(invoice.uuid);
            // const pdfOptions = this.pdfInvoiceService.getPDFOptions(invoice?.department?.templateCode)
            // const pdfBuffer = await this.utilsService.buildPdf(content, pdfOptions);

            const pdfBuffer = await this.pdfInvoiceService.buildPdfBuffer(invoice?.uuid);
            // const remoteFilePath = `${invoice?.department?.outboundPdf}/INV${invoice.IrbmUIN}.pdf`;
            const fileName = fileNameByInvoiceTypeAndEInvoiceNo(invoice?.eInvoiceNo, invoice?.invoiceType?.invoiceTypeCode) + ".pdf";
            const remoteFilePath = `${invoice?.department?.outboundPdf}/${fileName}`;

            await this.storageService.uploadBuffer(pdfBuffer, remoteFilePath);

            if (invoice?.department?.clientOutboundPdf && this.sftpClientService) {

                let remoteClientFilePath = `${invoice?.department?.clientOutboundPdf}/${fileName}`;
                await this.sftpClientService.uploadSftpBuffer(pdfBuffer, remoteClientFilePath);
                console.log(`[${LOCK_RESOURCE.PDF}]  File also save to SFTP Clint location`)
            }

            console.log(`[${LOCK_RESOURCE.PDF}]  response file successfully added to path: ${remoteFilePath}`);
            this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- The PDF ${fileName} is generated successfully`)
            return true;
        } catch (e) {
            console.error(`[${LOCK_RESOURCE.PDF}]  Not create`);
            console.log(e)
            return false;
        }

    }

    async convertIntoTextResponseOutboundJson(invoice: any): Promise<any> {
        try {
            if (!invoice || typeof invoice !== "object") {
                console.error(`[${LOCK_RESOURCE.JSON}]  Invalid invoice object`);
                return false;
            }


            if (!invoice.eInvoiceNo) {
                console.error(`[${LOCK_RESOURCE.JSON}] Invoice does not have an eInvoiceNo`);
                return false;
            }
            console.log(`[${LOCK_RESOURCE.JSON}] Call for eInvoiceNo: ${invoice.eInvoiceNo}`);
            const invoiceDetails = await this.invoiceService.findByEInvoiceNo(
                invoice.eInvoiceNo,
            );

            if (!invoiceDetails) {
                console.log(`[${LOCK_RESOURCE.JSON}] No invoice with this eInvoiceNo: ${invoice.eInvoiceNo}`);
                return false;
            }

            const invoiceWithStatus = {
                eInvoiceNumber: invoiceDetails.eInvoiceNo ?? "",
                eInvoiceDate: invoiceDetails.eInvoiceDate ?? "",
                eInvoiceTime: invoiceDetails.eInvoiceTime ?? "",
                eInvoiceStatus: invoiceDetails.eInvoiceStatus ?? "",
                UUID: invoiceDetails.uuid ?? "",
                IrbmUIN: invoiceDetails.IrbmUIN ?? "",
                IrbmLongID: invoiceDetails.IrbmLongID ?? "",
                "Date&TimeOfValidation": invoiceDetails?.validatedDateTime ?? "",
                QrCodeLink: (invoice?.IrbmUIN && invoice?.IrbmLongID) ? CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID) : '',
                message: "Successfully Validated invoice by IRBM.",
            };

            const data = JSON.stringify(
                invoiceWithStatus,
                null,
                2,
            );
            const fileName = fileNameByInvoiceTypeAndEInvoiceNo(invoice?.eInvoiceNo, invoice?.invoiceType?.invoiceTypeCode) + ".txt";

            const toPath = `${invoice?.department?.outboundJson}/${fileName}`;

            console.log(`[${LOCK_RESOURCE.JSON}]  fileName : ${fileName}. toPath: ${toPath}`)

            await this.storageService.uploadBuffer(Buffer.from(data) as Buffer, toPath);

            if (invoice?.department?.clientOutboundJson && this.sftpClientService) {
                let remoteClientFilePath = `${invoice?.department?.clientOutboundJson}/${fileName}`;
                await this.sftpClientService.uploadSftpBuffer(Buffer.from(data), remoteClientFilePath);
                console.log(`[${LOCK_RESOURCE.JSON}]  File also save to SFTP Clint location`)
            }
            this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- The JSON report ${fileName} is generated successfully`)
            console.log(`[${LOCK_RESOURCE.JSON}]  Text response file successfully added to path: ${toPath}`);
            return true;



        } catch (e) {
            console.error(`[${LOCK_RESOURCE.JSON}]  Not create`);
            console.log(e);
            return false;
        }
    }


}
