import { Injectable, Inject } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { randomUUID } from "crypto";
import { SettingService } from "src/modules/commons/setting/services/setting.service";
import { ConfigService } from '@nestjs/config';
import { InvoiceIO } from "src/modules/invoice/services/invoice-io.service";
import { Repository } from "typeorm";
import { SftpProcess } from "src/modules/sftp/entities/sftp-process.entity";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";
@Injectable()
export class SchedulerService {
  constructor(
    private invoiceIO: InvoiceIO,
    private settingService: SettingService,
    private readonly configService: ConfigService,
  ) { }

  @Cron(CronExpression.EVERY_MINUTE)
  async handleSFTPCron() {
    const sftpStatus = await this.settingService.get("sftpStatus");
    if (sftpStatus !== "1") {
      console.debug(`[${LOCK_RESOURCE.SFTP}] is currently off`);
      return;
    }
    const ins = `${new Date().getTime()}-${randomUUID()}`;
    const envVariable = this.configService.get<string>('STORAGE_PROVIDER');
    console.debug(`[${LOCK_RESOURCE.SFTP}] Called every minute`, ins);
    this.invoiceIO.getFileNames(ins, envVariable);
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async moveToOutboundSFTPCron() {
    const sftpStatus = await this.settingService.get("sftpStatus");
    if (sftpStatus !== "1") {
      console.debug(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] [Process File Move To Outbound] is currently off`);
      return;
    }
    const ins = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] [Process File Move To Outbound] Called every 5 minute`, ins);
    this.invoiceIO.moveFromProcessingToOutbound(ins);
  }

  @Cron(CronExpression.EVERY_5_MINUTES)
  async sendPdfSFTPCron() {
    const ins = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.PDF}] [sendPdfSFTPCron] called`);
    this.invoiceIO.saveInvoicePdfToSFTP(ins);
  }


  @Cron(CronExpression.EVERY_5_MINUTES)
  async sendOutboundJsonCron() {
    const ins = `${new Date().getTime()}-${randomUUID()}`;
    console.debug(`[${LOCK_RESOURCE.JSON}] [sendOutboundJsonCron] called`);
    await this.invoiceIO.saveInvoiceJsonToSFTP(ins);
  }

}
