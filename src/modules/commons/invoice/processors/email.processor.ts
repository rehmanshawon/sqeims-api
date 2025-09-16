import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_EMAIL } from "../constants/scheduler.constants";
import { InjectRepository } from "@nestjs/typeorm";
import AuditTrailEntity from "../../audit/entities/auditDetails.entity";
import { Repository } from "typeorm";
import * as nodemailer from "nodemailer";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { MailDto } from "src/common/dto/mail.dto";
import { INVOICE_FAILED } from "src/common/email-templates/email-template-for-failed";
import { BadRequestException, InternalServerErrorException } from "@nestjs/common";

@Processor(QUEUE_EMAIL)
export class EmailProcessor {
    constructor(
        @InjectRepository(AuditTrailEntity)
        private readonly auditTrailRepository: Repository<AuditTrailEntity>,
        private readonly helperConfigService: HelperConfigService
    ) { }

    @Process({ concurrency: 1 })
    async parse(job: Job<{ failedInvoice: any, eInvoiceId: string, index: number }>) {
        try {
            const { id, eInvoiceNo, validationError, actionTime } = job.data.failedInvoice;
            const year = new Date(actionTime).getFullYear();
            const invoiceLink = `${this.helperConfigService.getString("REDIRECT_BASEURL_FOR_FAILED_INVOICE")}/${eInvoiceNo}?year=${year}`;
            const formattedError = validationError ?? "Invoice validation failed: Please review and correct any missing or incorrect information."
            await this.delay(job.data.index * 1000);
            const mailDto = new MailDto();
            mailDto.to = this.helperConfigService.getString("CLIENT_EMAIL");
            mailDto.subject = `Action Required: Invoice Processing Failed for EInvoice No.: ${eInvoiceNo}`;
            mailDto.body = INVOICE_FAILED
                .replace(/#_INVOICE_NO_#/g, eInvoiceNo)
                .replace(/#_LINK_#/g, invoiceLink)
                .replace(/#_ERROR_MESSAGE_#/g, formattedError);

            const response = await this.sendEmailForFailedInvoice(mailDto);
            if (response.success) {
                console.log("Mail sent for failed")
                await this.auditTrailRepository
                    .createQueryBuilder()
                    .update('AuditTrailEntity')
                    .set({ isEmailSent: true })
                    .where('id = :id', { id: id })
                    .andWhere('isEmailSent = :isEmailSent', { isEmailSent: false })
                    .execute();
            }
        } catch (error) {
            console.log('Error from Email Sent:: ', error);
        }
    }


    async sendEmailForFailedInvoice({ to, subject, body }: any): Promise<any> {
        if (!to) {
            console.log('Invalid client Email')
            return
        }
        try {
            const options: any = {
                Pool: true,
                maxMessages: 1000,
                host: this.helperConfigService.getString("SMTP_HOST"),
                port: this.helperConfigService.getNumber("SMTP_PORT"),
                secure: false,
                auth: {
                    user: this.helperConfigService.getString("SMTP_USERNAME"),
                    pass: this.helperConfigService.getString("SMTP_PASSWORD"),
                },
            };
            const message = {
                from: this.helperConfigService.getString("SMTP_EMAIL"),
                to,
                subject,
                html: body,
            };
            const transporter = nodemailer.createTransport(options);
            transporter.verify(function (error) {
                if (error) {
                    console.log(error, '////////???????')
                    throw new BadRequestException(
                        "verify connection configuration failed",
                    );
                } else {
                    console.log("Server is ready to take our messages");
                }
            });
            const info = await transporter.sendMail(message);
            if (info?.accepted?.length) {
                return {
                    success: true,
                    message: "email successfully sent"
                };
            } else {
                throw new InternalServerErrorException("Something went wrong");
            }
        } catch (error) {
            console.log({ error });
            const errorMsg = error?.response?.message
                ? error?.response?.message
                : error?.sqlMessage
                    ? error.sqlMessage
                    : "Internal Error";
            throw new BadRequestException(errorMsg, {
                cause: new Error(),
                description: "Bad Request",
            });
        }
    }
    delay(ms: number) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    async sendEmailForCrossingTransactionLimit({ to, subject, body }: any): Promise<any> {
        if (!to) {
            console.log('Invalid client Email')
            return
        }
        try {
            const options: any = {
                Pool: true,
                maxMessages: 1000,
                host: this.helperConfigService.getString("SMTP_HOST"),
                port: this.helperConfigService.getNumber("SMTP_PORT"),
                secure: false,
                auth: {
                    user: this.helperConfigService.getString("SMTP_USERNAME"),
                    pass: this.helperConfigService.getString("SMTP_PASSWORD"),
                },
            };
            const message = {
                from: this.helperConfigService.getString("SMTP_EMAIL"),
                to,
                subject,
                html: body,
            };
            const transporter = nodemailer.createTransport(options);
            transporter.verify(function (error) {
                if (error) {
                    console.log(error, '////////???????')
                    throw new BadRequestException(
                        "verify connection configuration failed",
                    );
                } else {
                    console.log("Server is ready to take our messages");
                }
            });
            const info = await transporter.sendMail(message);
            if (info?.accepted?.length) {
                return {
                    success: true,
                    message: "email successfully sent"
                };
            } else {
                throw new InternalServerErrorException("Something went wrong");
            }
        } catch (error) {
            console.log({ error });
            const errorMsg = error?.response?.message
                ? error?.response?.message
                : error?.sqlMessage
                    ? error.sqlMessage
                    : "Internal Error";
            throw new BadRequestException(errorMsg, {
                cause: new Error(),
                description: "Bad Request",
            });
        }
    }

}
