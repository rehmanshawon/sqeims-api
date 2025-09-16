import { Process, Processor } from '@nestjs/bull';
import { Job } from 'bull';
import { Notification2Service } from 'src/modules/notification/services/notification2.service';
import { LoggerService } from 'src/shared/services/logger.service';

@Processor('notification-queue')
export class NotificationProcessor {
  constructor(
    private readonly notificationService: Notification2Service, // Inject your service to send emails
    private readonly loggerService: LoggerService,
  ) {}

  @Process('send-daily-notification')
  async handleSendDailyNotification(job: Job) {
    const { companyId, schedulerId } = job.data;
    this.loggerService.logInfo(`Processing Daily notification for company ${companyId} with schedulerId ${schedulerId}`);
    await this.notificationService.sendNotificationsForCompany(companyId, 'daily', schedulerId);
  }

  @Process('send-weekly-notification')
  async handleSendWeeklyNotification(job: Job) {
    const { companyId, schedulerId } = job.data;
    this.loggerService.logInfo(`Processing Weekly notification for company ${companyId} with schedulerId ${schedulerId}`);
    await this.notificationService.sendNotificationsForCompany(companyId, 'weekly', schedulerId);
  }

  @Process('send-monthly-notification')
  async handleSendMonthlyNotification(job: Job) {
    const { companyId, schedulerId } = job.data;
    this.loggerService.logInfo(`Processing Monthly notification for company ${companyId} with schedulerId ${schedulerId}`);
    await this.notificationService.sendNotificationsForCompany(companyId, 'monthly', schedulerId);
  }
  
}
