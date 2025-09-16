import {
  BadRequestException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { HelperConfigService } from "../../../shared/services/helper-config.service";
import * as nodemailer from "nodemailer";
import { MailDto } from "../../../common/dto/mail.dto";
import { SettingService } from "../../commons/setting/services/setting.service";
import { InjectRepository } from "@nestjs/typeorm";
import dayjs from 'dayjs';
import {
  FilterOperator,
  paginate,
  Paginated,
  PaginateQuery,
} from "nestjs-paginate";
import { Between, DeleteResult, In, MoreThanOrEqual, Repository } from "typeorm";
import {
  NotificationCreateDto,
  NotificationUpdateDto,
} from "../dto/notification.dto";
import NotificationEntity from "../entities/notification.entity";
import UserEntity from "src/modules/users/entities/user.entity";

import { TEMPLATE_TIMESHEET_SUBMIT_REMINDER } from "src/common/email-templates/submit-timesheet-reminder.template";
import { TEMPLATE_TIMESHEET_APPROVE_REMINDER } from "src/common/email-templates/approve-timesheet-reminder.template";
import { DAILY_EMAIL_NOTIFICATION_TEMPLATE } from "src/common/email-templates/daily-email-notification.template";
import { WEEKLY_EMAIL_NOTIFICATION_TEMPLATE } from "src/common/email-templates/weekly-email-notification.template";
import { MONTHLY_EMAIL_NOTIFICATION_TEMPLATE } from "src/common/email-templates/monthly-email-notification.template";
import {
  NotificationChannelEnum,
  NotificationEventEnum,
  NotificationPriorityEnum,
  NotificationStatus,
  NotificationTypeEnum,
} from "src/common/constants/notification-types";
import { UtilsService } from "src/shared/services/utils.service";
import DepartmentEntity from "src/modules/commons/department/entities/department.entity";
import RoleEntity from "src/modules/role/entities/role.entity";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import { EInvoiceStatus } from "src/modules/commons/invoice/constants/e-invoice-status";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import { v4 as uuidv4 } from "uuid";
import { LoggerService } from "src/shared/services/logger.service";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import { ValidationStatus } from "src/modules/commons/audit/constants/validation-status";

@Injectable()
export class Notification2Service {

  private readonly frontendUrl: string;

  constructor(
    @InjectRepository(NotificationEntity)
    private readonly notificationRepository: Repository<NotificationEntity>,

    @InjectRepository(UserEntity)
    private readonly userRepository: Repository<UserEntity>,

    @InjectRepository(RoleEntity)
    private readonly roleRepository: Repository<RoleEntity>,

    @InjectRepository(DepartmentEntity)
    private readonly departmentRepository: Repository<DepartmentEntity>,    
    
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMaster: Repository<AuditTrailMasterEntity>,

    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,

    private readonly helperConfigService: HelperConfigService,

    private readonly settingService: SettingService,

    private readonly utils: UtilsService,

    @InjectQueue('notification-queue') private notificationQueue: Queue,

    private readonly loggerService: LoggerService,
  ) {
    this.frontendUrl = this.helperConfigService.feAppConfig.frontEndUrl;
  }

  public findAll(query: PaginateQuery): Promise<Paginated<NotificationEntity>> {
    return paginate(query, this.notificationRepository, {
      relations: {
        sender: true,
        receiver: true,
      },
      sortableColumns: ["id"],
      //nullSort: 'last',
      searchableColumns: [
        "id",
        "notificationStatus",
        "notificationType",
        "notificationChannel",
        "eventReason",
      ],
      defaultSortBy: [["id", "DESC"]],
      filterableColumns: {
        notificationStatus: [FilterOperator.EQ],
        notificationType: [FilterOperator.EQ],
        notificationChannel: [FilterOperator.EQ],
      },
    });
  }

  async findOne(id: number): Promise<NotificationEntity> {
    return this.notificationRepository.findOne({
      where: { id },
      relations: {
        sender: true,
        receiver: true,
      },
    });
  }

  async create(
    createNotificationDto: NotificationCreateDto,
  ): Promise<NotificationEntity | undefined> {
    try {
      //sender find
      const notificationSender = await this.userRepository.findOneBy({
        id: createNotificationDto.sender,
      });

      if (!notificationSender) {
        throw new NotFoundException("notification sender not found!");
      }

      //receiver find
      const notificationReceiver = await this.userRepository.findOneBy({
        id: createNotificationDto.receiver,
      });

      if (!notificationReceiver) {
        throw new NotFoundException("notification receiver not found!");
      }

      return await this.notificationRepository.save({
        ...createNotificationDto,
        sender: notificationSender,
        receiver: notificationReceiver,
      });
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
      // throw error;
    }
  }

  async update(
    id: number,
    updateNotificationDto: NotificationUpdateDto,
  ): Promise<NotificationEntity | undefined> {
    try {
      //sender find
      const notificationSender = await this.userRepository.findOneBy({
        id: updateNotificationDto.sender,
      });
      // console.log("<<<<<<notificationSender>>>>>>>>", notificationSender);

      if (!notificationSender) {
        throw new NotFoundException("notification sender not found!");
      }

      //receiver find
      const notificationReceiver = await this.userRepository.findOneBy({
        id: updateNotificationDto.receiver,
      });
      // console.log("<<<<<<notificationReceiver>>>>>>>>", notificationReceiver);

      if (!notificationReceiver) {
        throw new NotFoundException("notification receiver not found!");
      }

      await this.notificationRepository.update(id, {
        ...updateNotificationDto,
        sender: notificationSender,
        receiver: notificationReceiver,
      });
      // const updatedNotificationPolicy = await this.notificationRepository.update(id,newNotificationTpe);
      return await this.notificationRepository.findOneBy({ id: id });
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
      // throw error;
    }
  }

  async remove(id: string): Promise<DeleteResult> {
    return await this.notificationRepository.delete(id);
  }

  async timesheetSubmissionReminder(
    user: UserEntity,
    employee: any,
    workorder: any,
    month: number,
    cycle: string,
    res: any,
  ): Promise<NotificationEntity | undefined> {
    const fulName = employee.user.firstName + " " + employee.user.lastName;

    const siteUrl = this.helperConfigService.getString("SITE_URL");
    //send email:
    const mailDto = new MailDto();
    mailDto.to = employee.user.email;
    mailDto.subject =
      "Skill Quotient : Timesheet Reminder - (" +
      employee.employeeId +
      ")" +
      " - " +
      this.utils.getFullMonth(month) +
      "(" +
      cycle +
      ")";
    mailDto.body = TEMPLATE_TIMESHEET_SUBMIT_REMINDER.replace(
      new RegExp("#_NAME_#", "g"),
      fulName,
    )
      .replace(new RegExp("#_EMPLOYEE_ID_#", "g"), employee.employeeId)
      .replace(new RegExp("#_WORKORDER_ID_#", "g"), workorder.workorderId)
      .replace(
        new RegExp("#_TIMESHEET_MONTH_CYCLE_#", "g"),
        this.utils.getFullMonth(month) + "(" + cycle + ")",
      )
      .replace(
        new RegExp("#_TIMESHEET_MONTH_#", "g"),
        this.utils.getFullMonth(month),
      )
      .replace(new RegExp("#_TIMESHEET_CYCLE_#", "g"), cycle)
      .replace(new RegExp("#_SITE_URL_#", "g"), siteUrl);
    try {
      const result = await this.sendMail(mailDto);
      if (result?.success === true) {
        const newNtfObj = new NotificationEntity();
        newNtfObj.priorityNo = NotificationPriorityEnum.IMPORTANT;
        newNtfObj.sender = user;
        newNtfObj.receiver = employee.user;
        newNtfObj.notificationType = NotificationTypeEnum.TIMESHEET;
        newNtfObj.notificationChannel = NotificationChannelEnum.EMAIL;
        newNtfObj.notificationEvent =
          NotificationEventEnum.ON_TIMESHEET_NOTSUBMIT;
        newNtfObj.notificationStatus = NotificationStatus.SENT;
        newNtfObj.msgBody = JSON.stringify(mailDto);
        newNtfObj.eventReason =
          "Event triggered by sender manually by clicking button from admin panel";
        newNtfObj.user = user;
        //todo: have to send proper info to keep record of this email notification
        await this.notificationRepository.save(newNtfObj);

        //temporarily send success response
        return res.status(HttpStatus.OK).json({
          statusCode: HttpStatus.OK,
          message: {
            success: [
              {
                status: "Success",
                data: `${fulName} (${result?.data?.accepted[0]})`,
              },
            ],
            failed: result?.data?.rejected,
            sentEmailStatus:
              result?.data?.rejected.length > 0 ? "failed" : "success",
          },
        });
      } else {
        return res.status(HttpStatus.OK).json({
          statusCode: HttpStatus.OK,
          message: {
            success: result?.data?.accepted,
            failed: [
              {
                status: "Failed",
                data: `${fulName} (${result?.data?.rejected[0]})`,
              },
            ],
            sentEmailStatus:
              result?.data?.rejected.length > 0 ? "failed" : "success",
          },
        });
        // throw new BadRequestException("Email not sent!");
      }
    } catch (error) {
      this.loggerService.logError(`Notification2Service/timesheetSubmissionReminder this error is: ${error}`);
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        message: "Email not sent!",
      });
      // throw error;
    }

   // throw new BadRequestException("An error occurred!");
  }

  async timesheetApprovalReminder(
    senderUser: UserEntity,
    receiverUsers: any,
    workorder: any,
    timesheet: any,
    res: any,
  ): Promise<NotificationEntity | undefined> {
    try {
      const allPromiseResponse = receiverUsers.map(
        async (approverUser: any) => {
          try {
            const getResponse = await this.mailProcess(
              senderUser,
              approverUser,
              // workorder,
              // timesheet
            );
            return { status: "Success", data: getResponse };
          } catch (error) {
            return { status: "Failed", data: error };
          }
        },
      );
      const successResponses = await Promise.all(allPromiseResponse);
      const successEmail = successResponses.filter((res) => {
        if (res.status === "Success") {
          return res.data;
        }
      });
      const failedEmail = successResponses.filter((res) => {
        if (res.status === "Failed") {
          return res.data;
        }
      });
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        message: {
          success: successEmail,
          failed: failedEmail,
          sentEmailStatus: failedEmail.length > 0 ? "failed" : "success",
        },
      });
      
    } catch (error) {
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        message: "Email not sent!",
      });
      // throw error;
    }

    throw new BadRequestException("An error occurred!");
  }

  //will be used for gmail smtp
  async sendMail_X({ to, subject }: MailDto): Promise<any> {
    try {
      const options: any = {
        service: "gmail",
        auth: {
          type: "Auth2",
          user: this.helperConfigService.getString("GMAIL_USER"),
          pass: this.helperConfigService.getString("GMAIL_PASS"),
        },
      };

      const message = {
        // from: this.helperConfigService.getString('GMAIL_USER'),
        to,
        subject: subject,
        html: "Hello World",
      };
      const transporter = nodemailer.createTransport(options);

      // verify connection configuration
      transporter.verify(function (error) {
        if (error) {
          throw new BadRequestException(
            "verify connection configuration failed",
          );
        } else {
          console.log("Server is ready to take our messages");
        }
      });
      const info = await transporter.sendMail(message);

      if (info?.accepted?.length) {
        return "email successfully sent";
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
      // throw error;
    }
  }

  //used for AWS SES SMTP email transporter
  async sendMail({ to, subject, body, attachments }: MailDto): Promise<any> {
    //! Temporary Config
    try {
      const options = {
        host: this.helperConfigService.getString("SMTP_HOST"),
        port: this.helperConfigService.getNumber("SMTP_PORT"),
        secure: false, // true for 465, false for other ports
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

      // verify connection configuration
      const verify = await transporter.verify();
      if (verify) {
        const data = await transporter.sendMail({ ...message, attachments });
        return { success: true, data };
      } else {
        throw new InternalServerErrorException("verify failed");
      }
    } catch (error) {
      console.log({ error });
      const errorMsg = error?.response?.message
        ? error?.response?.message
        : error?.sqlMessage
        ? error.sqlMessage
        : "Internal Error";
      this.loggerService.logError(`Notification2Service/sendMail throwing an error while sending mail, error is ${errorMsg} .`)
      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }

  async mailProcess(
    senderUser: UserEntity,
    approverUser: any,
    // workorder: WorkorderEntity,
    // timesheet: TimesheetEntity
  ) {
    const siteUrl = this.helperConfigService.getString("SITE_URL");
    const fullName = approverUser.firstName + " " + approverUser.lastName;
    
    //send email:
    const mailDto = new MailDto();
    mailDto.to = approverUser.email;
    mailDto.subject =
      "Skill Quotient : Timesheet Reminder - (" +
      // workorder?.employee?.employeeId +
      // "-" +
      // timesheet.timesheetId;
      ")";
    mailDto.body = TEMPLATE_TIMESHEET_APPROVE_REMINDER.replace(
      new RegExp("#_NAME_#", "g"),
      fullName,
    ).replace(new RegExp("#_SITE_URL_#", "g"), siteUrl);
    
    try {
      const result = await this.sendMail(mailDto);
      const newNtfObj = new NotificationEntity();
      newNtfObj.priorityNo = NotificationPriorityEnum.IMPORTANT;
      newNtfObj.sender = senderUser;
      newNtfObj.receiver = approverUser;
      newNtfObj.notificationType = NotificationTypeEnum.TIMESHEET;
      newNtfObj.notificationChannel = NotificationChannelEnum.EMAIL;
      newNtfObj.notificationEvent =
        NotificationEventEnum.ON_TIMESHEET_NOTAPPROVED;
      
      if (result?.success === true) {
        newNtfObj.notificationStatus = NotificationStatus.SENT;
      } else {
        newNtfObj.notificationStatus = NotificationStatus.SENT_FAILED;
        throw new Error(`${fullName}(${approverUser?.email})`);
      }
      
      newNtfObj.msgBody = JSON.stringify(mailDto);
      newNtfObj.eventReason =
        "Event triggered by sender manually by clicking button from admin panel";
      newNtfObj.user = senderUser;
      await this.notificationRepository.save(newNtfObj);
      
      return `${fullName}(${approverUser?.email})`;
    } catch (error) {
      console.error(error); // Log the error for debugging purposes
      throw new Error("Email not sent!");
    }
  }

  async scheduleNotifications(notificationType: 'daily' | 'weekly' | 'monthly') {
    try {
        
      const companies = await this.departmentRepository.find(); // Get all companies
      if (companies.length === 0){
        this.loggerService.logInfo(`Notification2Service/scheduleNotifications Entity not fund while scheduling ${notificationType} email notification at ${dayjs().format('DD, MM, YYYY HH:mm:ss')} `)
        return;
      }
      for (const company of companies) {
        const settings = company?.settings;
        // Check the appropriate notification setting based on the type
        const notificationSettingKey = `${notificationType}EmailNotification`;
        this.loggerService.logInfo(`Notification2Service/scheduleNotifications Entity name is ${company?.name} which id is ${company?.id}, ${notificationType} email notification is ${settings?.[notificationSettingKey] } `)
        if (settings?.[notificationSettingKey] === 'true') {
          // Generate a schedulerId for each company
          const schedulerId = `${new Date().getTime()}-${uuidv4()}`;
          // Add a job to the queue for the company with the generated schedulerId
          await this.notificationQueue.add(`send-${notificationType}-notification`, {
            companyId: company.id,
            schedulerId,
          }, {
            attempts: 3,  // Retries job 3 times before failing
            backoff: 5000 // Wait for 5 seconds between attempts
          });
        }
      }

    } catch (error) {
      this.loggerService.logError(`Notification2Service/scheduleNotifications throwing an error ${error} .`)
    }

  }
  

  async sendNotificationsForCompany(companyId: any, notificationType: 'daily' | 'weekly' | 'monthly', schedulerId?: any) {

    try {
      const users = await this.getAdminAndSuperAdminUsersByCompany(companyId);
      // console.log('users ', users)
      if (users.length === 0) {
        this.loggerService.logInfo(`Notification2Service/sendNotificationsForCompany Admin/Super Admin not fund while sending ${notificationType} notification at ${dayjs().format('DD, MM, YYYY HH:mm:ss')}.`)
        return; // Skip if no users
      }

      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);

      let groupedInvoices;
      let dateRange;
      let to;
      // Set up date ranges and group invoices based on frequency
      if (notificationType === 'daily') {
          const monthShortNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
          const formattedDate = `${yesterday.getDate().toString().padStart(2, '0')} ${monthShortNames[yesterday.getMonth()]}`;

          const startOfDay = dayjs(yesterday).startOf('day').toDate();
          const endOfDay = dayjs(yesterday).endOf('day').toDate();

          groupedInvoices = await this.groupInvoicesByDateRange(companyId, startOfDay, endOfDay);
    
          // Generate email content
          dateRange = formattedDate;
          const emailContent = await this.generateEmailContent(companyId, groupedInvoices, formattedDate, DAILY_EMAIL_NOTIFICATION_TEMPLATE);
           to = users.map(user => user.email).join(',');
          // console.log("to daily ", to)
          // to = 'osman.goni@skillquotientgroup.com'
          const param = this.buildEmailParams(to, dateRange, emailContent, 'Daily');

          try {
            const {success, ...others} = await this.sendMail(param)
            return success === true ? ` Daily Email Notification Sent to ${to}` : 'Failed to send daily summary email!';
            // return param;
          } catch (error) {
            this.loggerService.logError(`Notification2Service/sendNotificationsForCompany Failed to send daily email for company ${companyId} and err is ${error}.`)
            console.error(`Failed to send daily email for company ${companyId}:`, error);
          }

      } else if (notificationType === 'weekly') {
          const sevenDaysAgos = new Date(today);
          sevenDaysAgos.setDate(today.getDate() - 7);
          const startOfDay = dayjs(sevenDaysAgos).startOf('day').toDate();
          const endOfDay = dayjs(yesterday).endOf('day').toDate();

          groupedInvoices = await this.groupInvoicesByDateRange(companyId, startOfDay, endOfDay);
          
          const startDate = dayjs(sevenDaysAgos).format('YYYY-MM-DD');
          const endDate = dayjs(today).subtract(1, 'day').format('YYYY-MM-DD');
          groupedInvoices["startDate"] = startDate;
          groupedInvoices["endDate"] = endDate;

          dateRange = this.getLast7DaysRange();
          const emailContent = await this.generateEmailContent(companyId, groupedInvoices, dateRange, WEEKLY_EMAIL_NOTIFICATION_TEMPLATE);
           to = users.map(user => user.email).join(',');
          // console.log("to weekly ", to)
          // to = 'osman.goni@skillquotientgroup.com'
          const param = this.buildEmailParams(to, dateRange, emailContent, 'Weekly');

          try {
            const {success, ...others} = await this.sendMail(param)
            return success === true ? `Weekly Email Notification Sent to ${to}` : 'Failed to send weekly summary email!';
          } catch (error) {
            this.loggerService.logError(`Notification2Service/sendNotificationsForCompany Failed to send weekly email for company ${companyId} and err is ${error}.`)
            console.error(`Failed to send weekly email for company ${companyId}:`, error);
          }

      } else if (notificationType === 'monthly') {
        const today = new Date();
        const firstDayOfLastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
        const lastDayOfLastMonth = new Date(today.getFullYear(), today.getMonth(), 0);
        
        groupedInvoices = await this.groupInvoicesByDateRange(companyId, firstDayOfLastMonth, lastDayOfLastMonth);
        
          const startDate = dayjs(firstDayOfLastMonth).format('YYYY-MM-DD');
          const endDate = dayjs(lastDayOfLastMonth).format('YYYY-MM-DD');

          groupedInvoices["startDate"] = startDate;
          groupedInvoices["endDate"] = endDate;

          dateRange = this.getCurrentMonthRange();
          const emailContent = await this.generateEmailContent(companyId, groupedInvoices, dateRange, MONTHLY_EMAIL_NOTIFICATION_TEMPLATE);
          to = users.map(user => user.email).join(',');
          // console.log("to monthly ", to)
          // to = 'osman.goni@skillquotientgroup.com'
          const param = this.buildEmailParams(to, dateRange, emailContent, 'Monthly');

          try {
            const {success, ...others} = await this.sendMail(param)
            return success === true ? ` Monthly Email Notification Sent to ${to}` : 'Failed to send monthly summary email!';
          } catch (error) {
              this.loggerService.logError(`Notification2Service/sendNotificationsForCompany Failed to send monthly email for company ${companyId} and err is ${error}.`)
              console.error(`Failed to send monthly email for company ${companyId}:`, error);
          }
      }

      this.loggerService.logInfo(`Notification2Service/sendNotificationsForCompany ${notificationType} notification successfully sent to this mail ${to} `)

    } catch (error) {
      this.loggerService.logError(`Notification2Service/sendNotificationsForCompany throwing an error ${error} .`)
    }

  }



  async getAdminAndSuperAdminUsersByCompany(companyId: number | number[]): Promise<any[]> {
    const roles = await this.roleRepository.find({
      where: {
        title: In(["ADMIN", "SUPER_ADMIN"]),
      },
    });
    const roleIds = roles.map((role) => role.id);
  
    return this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .leftJoinAndSelect('user.departments', 'department')
      .where('department.id IN (:...companyIds)', { companyIds: Array.isArray(companyId) ? companyId : [companyId] })
      .andWhere('role.id IN (:...roleIds)', { roleIds })
      .getMany();
  }


  async groupInvoicesByDateRange(companyId: any, startDate: Date, endDate: Date) {
    
    const invoices = await this.auditTrailMaster
        .createQueryBuilder('audit_trail_master')
        .leftJoinAndSelect(
          'audit_trail_master.auditTrailDetails', 
          'audit_trail_details',
          'audit_trail_details.id = ' +
          '(SELECT id FROM audit_trail_details ' +
          'WHERE audit_trail_details.auditTrailMasterId = audit_trail_master.id ' +
          'ORDER BY audit_trail_details.createdAt DESC LIMIT 1)'
        )
        .leftJoinAndSelect('audit_trail_master.invoice', 'invoice')
        .where('audit_trail_master.departmentId = :companyId', { companyId })
        .andWhere('audit_trail_master.receivedDate BETWEEN :start AND :end', {
            start: startDate,
            end: endDate,
        })
        .select(['audit_trail_master.id', 'audit_trail_details.validationStatus'])
        .getMany();

    const statusCounts = this.initializeStatusCounts(invoices.length);

    invoices.forEach(invoice => {
      const validationStatus = invoice.auditTrailDetails[0]?.validationStatus;
      if (validationStatus) {
          switch (validationStatus) {
              case ValidationStatus.FAILED: statusCounts.failed++; break;
              case ValidationStatus.PASSED: statusCounts.passed++; break;
              case ValidationStatus.REJECTED: statusCounts.rejected++; break;
              case ValidationStatus.SUBMITTED: statusCounts.submitted++; break;
              case ValidationStatus.INVALID: statusCounts.invalid++; break;
              case ValidationStatus.VALIDATED: statusCounts.validated++; break;
              case ValidationStatus.CANCELLED: statusCounts.cancelled++; break;
              case ValidationStatus.ACCEPTED: statusCounts.accepted++; break;
              default: break;
          }
      }
    });

    return statusCounts;
  }
  

  initializeStatusCounts(receivedCount: number) {
    return {
      received: receivedCount,
      failed: 0,
      passed: 0,
      rejected: 0,
      submitted: 0,
      invalid: 0,
      validated: 0,
      cancelled: 0,
      accepted: 0,
    };
  }

  async generateEmailContent(companyId: any, groupedInvoices: any, date: string, template:any): Promise<string> {
   
    try {
      const company = await this.departmentRepository.findOneBy({ id: companyId });

      // Data to be passed into the template
      const templateData = {
        departmentId:company.id,
        clientName:company.name,
        clientEntityName: company.companyCode,
        date,
        ...groupedInvoices,
      };
      
      // Use a constant template or load it dynamically if needed
      const body = template
        .replace(/#_date_#/g, date)
        .replace(/#_frontendUrl_#/g, this.frontendUrl)
        .replace(/#_clientName_#/g, templateData?.clientName)
        .replace(/#_startDate_#/g, templateData?.startDate)
        .replace(/#_endDate_#/g, templateData?.endDate)
        .replace(/#_departmentID_#/g, templateData?.departmentId)
        .replace(/#_clientEntityName_#/g, templateData?.clientEntityName)
        .replace(/#_receivedCount_#/g, templateData.received.toString())
        .replace(/#_failedCount_#/g, templateData.failed.toString())
        .replace(/#_passedCount_#/g, templateData.passed.toString())
        .replace(/#_rejectedCount_#/g, templateData.rejected.toString())
        .replace(/#_submittedCount_#/g, templateData.submitted.toString())
        .replace(/#_invalidCount_#/g, templateData.invalid.toString())
        .replace(/#_validatedCount_#/g, templateData.validated.toString())
        .replace(/#_cancelledCount_#/g, templateData.cancelled.toString())
        .replace(/#_acceptedCount_#/g, templateData.accepted.toString());

      return body;

    } catch (error) {
      console.error('Error generating email content:', error);
      throw new Error('Failed to generate email content');
    }
  }


  buildEmailParams(to: string, date: string, emailContent: string, frequency: 'Daily' | 'Weekly' | 'Monthly') {
    return {
      to,
      subject: `${frequency} Invoice Summary for ${date}`,
      body: emailContent,
      attachments: [],
      bcc: []
    };
  }
  

  getLast7DaysRange(): string {
    const today = dayjs();
    
    // Calculate the previous day (yesterday)
    const yesterday = today.subtract(1, 'day');
    
    // Calculate the date 7 days ago from yesterday
    const sevenDaysAgo = yesterday.subtract(6, 'day'); // Start date (7 days ago)

    // Format the dates as `DD MMM YYYY`
    const startDateFormatted = sevenDaysAgo.format('DD MMM');
    const endDateFormatted = yesterday.format('DD MMM');

    return `${startDateFormatted} - ${endDateFormatted}`;
  }

  getCurrentMonthRange(): string {
    const today = dayjs();
  
  
    const firstDayOfMonth = today.subtract(1, 'month').startOf('month'); // First day of the previous month
    const lastDayOfMonth = today.subtract(1, 'month').endOf('month');    // Last day of the previous month
    
    // Format the dates as `DD MMM`
    const startDateFormatted = firstDayOfMonth.format('DD MMM');
    const endDateFormatted = lastDayOfMonth.format('DD MMM');
  
    return `${startDateFormatted} - ${endDateFormatted}`;
  }
  
  
}
