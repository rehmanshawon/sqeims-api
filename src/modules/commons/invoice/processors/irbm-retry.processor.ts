import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_IRBM_RETRY } from "../constants/scheduler.constants";
import { InvoiceService } from "../services/invoice.service";
import { InvoiceProcessor } from "./invoice.processor";
import { LoggerService } from "src/shared/services/logger.service";
import { LOCK_RESOURCE } from "../constants/lock.constants";

@Processor(QUEUE_IRBM_RETRY)
export class IRBMRetryProcessor {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly invoiceProcessor: InvoiceProcessor,
    private readonly loggerService: LoggerService,
  ) { }

  @Process({ concurrency: 5 })
  async parse(job: Job<{ eInvoiceNo: string, id: number }>) {
    try {
      const result = await this.invoiceProcessor.prepareAndSubmit(job.data.id);
      console.log(`[${LOCK_RESOURCE.RETRY}] Result from IRBM retry:: `, result);
    } catch (error) {
      console.log(`[${LOCK_RESOURCE.RETRY}] Error from IRBM retry:: `, error);
      this.loggerService.logError(error?.message, { irbm: true });
      this.loggerService.logError(error?.response?.data, { irbm: true });
      this.loggerService.logError(error?.response?.data?.error?.details, { irbm: true });
    }
  }


}
