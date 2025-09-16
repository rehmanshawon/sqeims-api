import { Injectable } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { Notification2Service } from "../services/notification2.service";
import { SettingService } from "src/modules/commons/setting/services/setting.service";
import { LoggerService } from "src/shared/services/logger.service";

@Injectable()
export class SchedulerService {
  constructor(
    private readonly notification2Service : Notification2Service,
    private readonly loggerService: LoggerService,
  ) { }


  @Cron(CronExpression.MONDAY_TO_FRIDAY_AT_8AM, {
    name: 'notifications',
    timeZone: 'Asia/Kuala_Lumpur',
  })
  async handleDailyNotifications() { 
      this.loggerService.logInfo(`SchedulerService/handleDailyNotifications Daily email notification initialing at ${new Date()} `)
      await this.notification2Service.scheduleNotifications('daily');
  }

  @Cron('0 8 * * 1', {
    timeZone: 'Asia/Kuala_Lumpur',
  })
  
  async handleWeeklyNotifications() {
      this.loggerService.logInfo(`SchedulerService/handleWeeklyNotifications Weekly email notification initialing at ${new Date()} `)
      await this.notification2Service.scheduleNotifications('weekly');
  }

  @Cron('0 8 1 * *', {
    timeZone: 'Asia/Kuala_Lumpur',
  })
  async handleMonthlyNotifications() {
    this.loggerService.logInfo(`SchedulerService/handleMonthlyNotifications Monthly email notification initializing at ${new Date()} `);
    await this.notification2Service.scheduleNotifications('monthly');
  }
  



}
