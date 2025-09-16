import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";
import { LockService } from "src/modules/commons/invoice/schedulers/lock.service";
// import InvoiceOriginalPayloadEntity from "src/modules/commons/invoice/entities/invoice-original-payload.entity";
import { QUEUE_INVOICE_CREATE } from "src/modules/commons/invoice/constants/scheduler.constants";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import InvoiceOriginalPayloadEntity from "../entities/invoice-original-payload.entity";
import dayjs from "dayjs";
import { LoggerService } from "../../../../shared/services/logger.service";

@Injectable()
export class InvoicePayloadService {
  invoiceTracker = {};
  constructor(
    @InjectRepository(InvoiceOriginalPayloadEntity)
    private readonly invoiceOriginalPayloadRepository: Repository<InvoiceOriginalPayloadEntity>,
    private readonly lockService: LockService,
    private readonly loggerService: LoggerService,
    @InjectQueue(QUEUE_INVOICE_CREATE) private queue: Queue,
  ) { }
  async findLast(where: {}={}): Promise<InvoiceOriginalPayloadEntity | null> {
    return this.invoiceOriginalPayloadRepository.findOne({
      where,
      order: {
        id: `DESC`,
      },
    });
  }
  async process(schedulerId: string): Promise<any> {
    if (await this.lockService.acquireLock(LOCK_RESOURCE.PROCESS, schedulerId)) {
      const invoices = await this.invoiceOriginalPayloadRepository
        .createQueryBuilder("invoice")
        .where("invoice.status = :status", {
          status: 1,
        })
        .limit(5)
        .getMany();

      console.log(`[${LOCK_RESOURCE.PROCESS}] Invoice Process for :: `, invoices.length, this.invoiceTracker);
      let length = invoices.length;
      if (length === 0) {
        await this.lockService.releaseLock(LOCK_RESOURCE.PROCESS, schedulerId);
      }
      invoices.forEach(async (invoice: InvoiceOriginalPayloadEntity) => {
        if (this.invoiceTracker[invoice.id]) {
          return;
        } else {
          this.invoiceTracker[invoice.id] = true;
        }

        setImmediate(async () => {
          const originalPayload = JSON.parse(invoice.originalPayload);
          try {
            const eInvoiceId = originalPayload.eInvoiceNo;

            const existingJob = await this.queue.getJob(eInvoiceId);

            if (!existingJob) {
              await this.queue.add(
                { dto: originalPayload, originalInvoiceId: invoice.id, source: invoice.source },
                { jobId: eInvoiceId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });
              console.log(`[${LOCK_RESOURCE.PROCESS}] | Job added with ID: ${eInvoiceId}`);
              this.loggerService.logInvoice(`${invoice.eInvoiceNo}-${dayjs(originalPayload.eInvoiceDate, "YYYY",).year()}-${originalPayload.companyCode}`, `${originalPayload.eInvoiceNo}:- invoice process scheduler initialized`)
              await this.invoiceOriginalPayloadRepository.update(invoice.id, { status: false });
            } else {
              console.log(`[${LOCK_RESOURCE.PROCESS}]  | Job with ID ${eInvoiceId} already exists.`);
            }

          } catch (error) {
            this.loggerService.logInvoice(`${invoice.eInvoiceNo}-${dayjs(originalPayload.eInvoiceDate, "YYYY",).year()}-${originalPayload.companyCode}`, `${originalPayload.eInvoiceNo}:- Error from Invoice process:, ${JSON.stringify(error)}`)
            console.log(`[${LOCK_RESOURCE.PROCESS}] Error from Invoice process:: `, error);
          } finally {
            delete this.invoiceTracker[invoice.id];
            length--;
            if (length === 0) {
              await this.lockService.releaseLock(LOCK_RESOURCE.PROCESS, schedulerId);
            }
          }
        })
      });
    } else {
      console.log(`[${LOCK_RESOURCE.PROCESS}] Invoice Payload Service Already working:: `, schedulerId);
    }
  }
}
