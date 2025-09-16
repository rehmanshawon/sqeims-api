import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import AuditTrailEntity from "src/modules/commons/audit/entities/auditDetails.entity";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";
import { LockService } from "src/modules/commons/invoice/schedulers/lock.service";
import { QUEUE_EMAIL } from "src/modules/commons/invoice/constants/scheduler.constants";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
@Injectable()
export class SendEmailService {
    tracker = {};
    constructor(
        @InjectRepository(AuditTrailEntity)
        private readonly auditTrailRepository: Repository<AuditTrailEntity>,
        private readonly lockService: LockService,
        @InjectQueue(QUEUE_EMAIL) private queue: Queue,
    ) { }
    async process(schedulerId: string): Promise<any> {
        if (await this.lockService.acquireLock(LOCK_RESOURCE.EMAIL, schedulerId)) {
            let failedInvoices = await this.auditTrailRepository
                .createQueryBuilder(`atd`)
                .leftJoinAndSelect(`atd.department`, `department`)
                .select([
                    `atd.id`,
                    `atd.eInvoiceNo`,
                    `atd.validationStatus`,
                    `atd.validationError`,
                    `atd.isEmailSent`,
                    `atd.actionTime`,
                    `atd.departmentId`, 
                    `department`
                ])
                .where(
                    `(atd.validationStatus = :failed OR atd.validationStatus = :invalid OR atd.validationStatus = :rejected)`,
                    { failed: `failed`, invalid: `invalid`, rejected: `rejected` }
                )
                .andWhere(`atd.isEmailSent = :emailStatus`, { emailStatus: false })
                .getMany();

            let length = failedInvoices.length;
            if (length === 0) {
                await this.lockService.releaseLock(LOCK_RESOURCE.EMAIL, schedulerId);
            }

            // console.log( `failedInvoices `, failedInvoices )

            failedInvoices.forEach(async (failedInvoice: any, index: number) => {
                if (this.tracker[failedInvoice.id]) {
                    return;
                } else {
                    this.tracker[failedInvoice.id] = true;
                }
                setImmediate(async () => {
                    try {
                        const eInvoiceId = failedInvoice.eInvoiceNo;
                        const existingJob = await this.queue.getJob(eInvoiceId);
                        if (!existingJob) {
                            let failedInvoiceNotification = failedInvoice?.department?.settings?.failedEmailNotification
                            if(failedInvoiceNotification === `true`){
                                // Add the job to the queue with the specified ID
                                await this.queue.add(
                                    { failedInvoice: failedInvoice, eInvoiceId: eInvoiceId, index: index },
                                    { jobId: eInvoiceId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });

                                console.log( `[${LOCK_RESOURCE.EMAIL}] | Job added with ID: ${eInvoiceId}`);
                            }else{
                                console.log(`[${LOCK_RESOURCE.EMAIL}] | This entity did not enabled for failed email notification.`);

                            }
                           
                        } else {
                            console.log(`[${LOCK_RESOURCE.EMAIL}] | Job with ID ${eInvoiceId} already exists.`);
                        }
                    } catch (error) {
                        console.log(`[${LOCK_RESOURCE.EMAIL}] | Error from Email:: `, error);
                    } finally {
                        delete this.tracker[failedInvoice.id];
                        length--;
                        if (length === 0) {
                            await this.lockService.releaseLock(LOCK_RESOURCE.EMAIL, schedulerId);
                        }
                    }
                })
            });
            // const promises = failedInvoices.map(async (failedInvoice, index) => {
            //     const { id, eInvoiceNo, validationError, actionTime } = failedInvoice;
            //     const year = new Date(actionTime).getFullYear();
            //     const invoiceLink = `${this.helperConfigService.getString("REDIRECT_BASEURL_FOR_FAILED_INVOICE")}/${eInvoiceNo}?year=${year}`;
            //     const formattedError = validationError ?? "Invoice validation failed: Please review and correct any missing or incorrect information."
            //     await this.delay(index * 1000);
            //     const mailDto = new MailDto();
            //     mailDto.to = this.helperConfigService.getString("CLIENT_EMAIL");
            //     mailDto.subject = `Action Required: Invoice Processing Failed for EInvoice No.: ${eInvoiceNo}`;
            //     mailDto.body = INVOICE_FAILED
            //         .replace(/#_INVOICE_NO_#/g, eInvoiceNo)
            //         .replace(/#_LINK_#/g, invoiceLink)
            //         .replace(/#_ERROR_MESSAGE_#/g, formattedError);

            //     const response = await this.sendEmailForFailedInvoice(mailDto);
            //     if (response.success) {
            //         console.log("Mail sent for failed")
            //         await this.auditTrailRepository
            //             .createQueryBuilder()
            //             .update(`AuditTrailEntity`)
            //             .set({ isEmailSent: true })
            //             .where(`id = :id`, { id: id })
            //             .andWhere(`isEmailSent = :isEmailSent`, { isEmailSent: false })
            //             .execute();
            //     }
            // })
            // try {
            //     await Promise.all(promises)
            //     console.log(`Email sent successfully for all failed invoice`)
            // } catch (error) {
            //     console.log(error)
            //     console.log(`Error to sending Email for failed Invoices: ${error.message}`)
            // }
        } else {
            console.log(`[${LOCK_RESOURCE.EMAIL}] Email Service Already working:: `, LOCK_RESOURCE.EMAIL, schedulerId);
        }
    }

}