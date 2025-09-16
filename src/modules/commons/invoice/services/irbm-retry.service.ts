import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import { InvoiceProcessor } from "src/modules/commons/invoice/processors/invoice.processor";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { LockService } from "../schedulers/lock.service";
import { LOCK_RESOURCE } from "../constants/lock.constants";
import { LoggerService } from "../../../../shared/services/logger.service";
import { EInvoiceStatus } from "../constants/e-invoice-status";
import dayjs from "dayjs";
import { Queue } from "bull";
import { InjectQueue } from "@nestjs/bull";
import { QUEUE_IRBM_RETRY, QUEUE_IRBM_VALIDATE } from "../constants/scheduler.constants";

@Injectable()
export class IRBMRetryService {
  tracker = {};
  constructor(
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    private readonly invoiceService: InvoiceService,
    private readonly invoiceProcessor: InvoiceProcessor,
    private readonly loggerService: LoggerService,
    private readonly lockService: LockService,
    @InjectQueue(QUEUE_IRBM_RETRY) private queue: Queue,
  ) { }

  async process(schedulerId: string): Promise<any> {
    if (await this.lockService.acquireLock(LOCK_RESOURCE.RETRY, schedulerId)) {
      const now = dayjs().format(`YYYY-MM-DD HH:mm:ss`);
      const invoices = await this.invoiceRepository
        .createQueryBuilder("invoice")
        .where("invoice.eInvoiceStatus = :status AND (nextHitDateTime < :now OR nextHitDateTime is NULL)", {
          status: EInvoiceStatus.PASSED,
          now
        })
        .limit(5)
        .getMany();

      console.log(`[${LOCK_RESOURCE.RETRY}] IRBM retry for :: `, invoices.length, this.tracker, now);
      let length = invoices.length;
      if (length === 0) {
        await this.lockService.releaseLock(LOCK_RESOURCE.RETRY, schedulerId);
      }
      invoices.forEach(async (invoice: InvoiceEntity) => {
        if (this.tracker[invoice.id]) {
          return;
        } else {
          this.tracker[invoice.id] = true;
        }
        let hitCount, nextHitDateTime;

        // Same invoice not pull with in 3 minute to prevent Duplicate submission 
        nextHitDateTime = dayjs().add(3, `minutes`).toDate();
        await this.invoiceRepository.update({ id: invoice.id}, { nextHitDateTime })

        setImmediate(async () => {
          try {

            const eInvoiceId = invoice.eInvoiceNo;
            const existingJob = await this.queue.getJob(eInvoiceId);
            if (!existingJob) {
              // Add the job to the queue with the specified ID
              await this.queue.add(
                { eInvoiceNo: eInvoiceId, id: invoice.id },
                { jobId: eInvoiceId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });
              this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- IRBM retry scheduler initialized`)
              console.log(`[${LOCK_RESOURCE.RETRY}] | Job added with ID: ${eInvoiceId}`);
            } else {
              console.log(`[${LOCK_RESOURCE.RETRY}] | Job with ID ${eInvoiceId} already exists.`);
            }
  
          } catch (error) {
            console.error(`[${LOCK_RESOURCE.RETRY}] Error from IRBM retry:: `, error);
            hitCount = invoice.hitCount + 1;
            nextHitDateTime = dayjs().add(hitCount * hitCount * 2, `minutes`).toDate();
          } finally {
            delete this.tracker[invoice.id];
            length--;
            if (length === 0) {
              await this.lockService.releaseLock(LOCK_RESOURCE.RETRY, schedulerId);
            }
          }
        })
      });
    }
  }
}
