import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { AcceptedInvoiceService } from "../services/accept-invoice.service";
import { IRBMRetryService } from "../services/irbm-retry.service";
import { IRBMValidateService } from "../services/irbm-validate.service";
import { randomUUID } from "crypto";
import { FileParserService } from "../services/file-parser.service";
//import { ModifySFTPFileProcessor } from "src/modules/sftp/processors/modifySFTPFile.processor";
import { SendEmailService } from "src/modules/invoice/services/email-for-failed-invoice.service";
import { SettingService } from "../../setting/services/setting.service";
import { InvoicePayloadService } from "../services/invoice-payload.service";
import { LOCK_RESOURCE } from "../constants/lock.constants";

@Injectable()
export class SchedulerService {
  constructor(
    private acceptedInvoiceService: AcceptedInvoiceService,
    private iRBMRetryService: IRBMRetryService,
    private iRBMValidateService: IRBMValidateService,
    //private modifySFTPFileProcessor: ModifySFTPFileProcessor,
    private sendEmailService: SendEmailService,
    private settingService: SettingService,
    private invoicePayloadService: InvoicePayloadService,
    // private fileParserService: FileParserService,
  ) { }

  @Cron(CronExpression.EVERY_6_HOURS)
  handleAcceptInvoiceCron() {
    const schedulerId = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.ACCEPTANCE}] Called`, schedulerId);
    this.acceptedInvoiceService.invoiceAcceptance(schedulerId);
  }

  // Increase the cron time from 10 sec to 30 sec to prevent Duplicate submission 
  @Cron(CronExpression.EVERY_30_SECONDS)
  async handleIRBMretryCron() {
    const IRBMhit = await this.settingService.get("IRBMhit");
    if (IRBMhit !== "1") {
      console.debug(`[${LOCK_RESOURCE.RETRY}] [IRBM RETRY] is currently off`);
      return;
    }
    const schedulerId = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.RETRY}] Handle IRBM Retry Cron Called`, schedulerId);
    this.iRBMRetryService.process(schedulerId);
  }

  // Increase the cron time from 10 sec to 30 sec to prevent Duplicate submission 
  @Cron(CronExpression.EVERY_30_SECONDS)
  async handleIRBMvalidateCron() {
    const IRBMhit = await this.settingService.get("IRBMhit");
    if (IRBMhit !== "1") {
      console.debug(`[${LOCK_RESOURCE.VALIDATION}] [IRBM Validate] is currently off`);
      return;
    }
    const schedulerId = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.VALIDATION}] Handle IRBM Validate Cron Called`, schedulerId);
    this.iRBMValidateService.process(schedulerId);
  }

  @Cron(CronExpression.EVERY_10_MINUTES)
  async SendEmailForFailedInvoiceCron() {
    const failedEmailSent = await this.settingService.get("failedEmailSent");
    if (failedEmailSent !== "1") {
      console.debug(`[${LOCK_RESOURCE.EMAIL}] [Failed Email] is currently off`);
      return;
    }
    const schedulerId = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.EMAIL}] Send Email For Failed Invoice Cron Called`);
    this.sendEmailService.process(schedulerId);
  }

  @Cron(CronExpression.EVERY_10_SECONDS)
  handleInvoiceCron() {
    const schedulerId = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.PROCESS}] Invoice Process Cron Called`, schedulerId);
    this.invoicePayloadService.process(schedulerId);
  }
}
