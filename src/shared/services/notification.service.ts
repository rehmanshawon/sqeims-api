import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from "@nestjs/common";
import sendGridTransporter from "nodemailer-sendgrid";
import { HelperConfigService } from "../../shared/services/helper-config.service";
import * as nodemailer from "nodemailer";
import { MailDto } from "../../common/dto/mail.dto";
import { SettingService } from "../../modules/commons/setting/services/setting.service";

@Injectable()
export class NotificationService {
  constructor(
    private readonly helperConfigService: HelperConfigService,

    private readonly settingService: SettingService,
  ) {}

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
  async sendMail({ to, subject, body }: MailDto): Promise<any> {
    const smtpOptins = await this.settingService.getBulk([
      "awsSesSmtpHost",
      "awsSesSmtpUser",
      "awsSesSmtpPass",
      "awsSesSmtpPort",
      "sendGridApiKey",
      "fromEmail",
    ]);

    const smtp_user = smtpOptins["awsSesSmtpUser"];
    const smtp_pass = smtpOptins["awsSesSmtpPass"];
    const smtp_email = smtpOptins["fromEmail"];
    const send_grid_api_Key = smtpOptins["sendGridApiKey"];

    console.info({ smtp_user, smtp_pass, smtp_email, to });
    try {
      const message = {
        from: smtp_email,
        to,
        subject,
        html: body,
      };

      // * Host, port and security should be tackled by sendgrid dashboard.
      const transporter = nodemailer.createTransport(
        sendGridTransporter({
          apiKey: send_grid_api_Key,
        }),
      );

      // verify connection configuration
      const verify = await transporter.verify();
      if (verify) {
        const data = await transporter.sendMail(message);
        return { success: true, data };
      } else {
        throw new InternalServerErrorException("verify failed");
      }
    } catch (error) {
      console.log({ error });
      let errorMsg: string;

      if (error?.response?.message) {
        errorMsg = error.response.message;
      } else if (error?.sqlMessage) {
        errorMsg = error.sqlMessage;
      } else {
        errorMsg = "Internal Error";
      }

      throw new BadRequestException(errorMsg, {
        cause: new Error(),
        description: "Bad Request",
      });
      // throw error;
    }
  }
}
