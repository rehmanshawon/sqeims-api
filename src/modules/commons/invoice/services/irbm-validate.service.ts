import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import { ValidationStatus } from "src/modules/commons/audit/constants/validation-status";
import { InvoiceProcessor } from "src/modules/commons/invoice/processors/invoice.processor";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import { ActionType } from "src/modules/commons/audit/constants/action-type";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import { CommTypes } from "src/modules/commons/audit/constants/comm-types";
import { ResType } from "src/modules/commons/audit/constants/res-type";
import { EInvoiceStatus } from "src/modules/commons/invoice/constants/e-invoice-status";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { LOCK_RESOURCE } from "../constants/lock.constants";
import { LockService } from "../schedulers/lock.service";
import dayjs from "dayjs";
import { Queue } from "bull";
import { InjectQueue } from "@nestjs/bull";
import { QUEUE_IRBM_VALIDATE } from "../constants/scheduler.constants";
import { LoggerService } from "../../../../shared/services/logger.service";

@Injectable()
export class IRBMValidateService {
  tracker = {};
  constructor(
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    private readonly auditTrailService: AuditTrailService,
    private readonly invoiceProcessor: InvoiceProcessor,
    private readonly invoiceService: InvoiceService,
    private readonly lockService: LockService,
    private readonly loggerService: LoggerService,
    @InjectQueue(QUEUE_IRBM_VALIDATE) private queue: Queue,
  ) { }

  async process(schedulerId: string): Promise<any> {
    if (await this.lockService.acquireLock(LOCK_RESOURCE.VALIDATION, schedulerId)) {
      const now = dayjs().format(`YYYY-MM-DD HH:mm:ss`);
      const invoices = await this.invoiceRepository
        .createQueryBuilder("invoice")
        .where("invoice.eInvoiceStatus = :status AND (nextHitDateTime < :now OR nextHitDateTime is NULL)", {
          status: EInvoiceStatus.SUBMITTED,
          now
        })
        .limit(5)
        .getMany();

      console.log(`[${LOCK_RESOURCE.VALIDATION}] IRBM validation for :: `, invoices.length, this.tracker, now);
      let length = invoices.length;
      if (length === 0) {
        await this.lockService.releaseLock(LOCK_RESOURCE.VALIDATION, schedulerId);
      }
      invoices.forEach(async (invoiceItem: any) => {
        if (this.tracker[invoiceItem.id]) {
          return;
        } else {
          this.tracker[invoiceItem.id] = true;
        }
        let hitCount, nextHitDateTime;

        // Same invoice not pull with in 3 minute to prevent Duplicate submission 
        nextHitDateTime = dayjs().add(3, `minutes`).toDate();
        await this.invoiceRepository.update({ id: invoiceItem.id }, { nextHitDateTime })

        setImmediate(async () => {
          try {
            const eInvoiceId = invoiceItem.eInvoiceNo;
            const existingJob = await this.queue.getJob(eInvoiceId);
            if (!existingJob) {
              // Add the job to the queue with the specified ID
              await this.queue.add(
                { eInvoiceNo: eInvoiceId, id: invoiceItem.id },
                { jobId: eInvoiceId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });
              this.loggerService.logInvoice(invoiceItem.eInvoiceNoYear, `${invoiceItem.eInvoiceNo}:- IRBM validate scheduler initialized`)
              console.log(`[${LOCK_RESOURCE.VALIDATION}] | Job added with ID: ${eInvoiceId}`);
            } else {
              console.log(`[${LOCK_RESOURCE.VALIDATION}]  | Job with ID ${eInvoiceId} already exists.`);
            }
            
          } catch (error) {
            console.error(`[${LOCK_RESOURCE.VALIDATION}] IRBM Validation Response message :: `, error?.message);
            console.error(`[${LOCK_RESOURCE.VALIDATION}] IRBM Validation Response Error :: `, error?.response?.data);
            console.error(`[${LOCK_RESOURCE.VALIDATION}] IRBM Validation Response Error details :: `, error?.response?.data?.error?.details);
            hitCount = invoiceItem.hitCount + 1;
            nextHitDateTime = dayjs().add(hitCount * hitCount * 10, `minutes`).toDate();
          } finally {
            delete this.tracker[invoiceItem.id];
            length--;
            if (length === 0) {
              await this.lockService.releaseLock(LOCK_RESOURCE.VALIDATION, schedulerId);
            }
          }
        })
      });
    }
  }
}
