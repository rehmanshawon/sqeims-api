import { ApiProperty } from "@nestjs/swagger";
import { IsOptional, IsNotEmpty, IsEnum } from "class-validator";
import {
  NotificationChannelEnum,
  NotificationEventEnum,
  NotificationPriorityEnum,
  NotificationStatus,
  NotificationTypeEnum,
} from "src/common/constants/notification-types";
import { Trim } from "../../../common/decorators/transforms.decorator";
import { Transform } from "class-transformer";

export class NotificationCreateDto {
  @ApiProperty({ type: "enum", enum: NotificationPriorityEnum })
  @IsEnum(NotificationPriorityEnum, {
    message:
      "Notification Priority must be one urgent, important, high, medium, low",
  })
  priorityNo: NotificationPriorityEnum;

  @ApiProperty({ required: true })
  @IsNotEmpty({ message: "Please select sender" })
  sender: number;

  @ApiProperty({ required: true })
  @IsNotEmpty({ message: "Please select receiver" })
  receiver: number;

  @ApiProperty({
    type: "enum",
    enum: NotificationEventEnum,
    default: NotificationEventEnum.ON_UNKNOWN,
  })
  @IsEnum(NotificationEventEnum, {
    message:
      "NotificationEvent must be one on-unknown, on-ts-notsubmit, on-ts-approved, on-ts-rejected, on-emp-suspended, on-emp-onbrd-approved, on-emp-onbrd-rejected, on-emp-offbrd-approved, on-emp-offbrd-rejected, on-emp-forgot-password, on-wo-expired, on-wo-suspended, on-usr-password-changed",
  })
  notificationEvent: NotificationEventEnum;

  @ApiProperty({
    type: "enum",
    enum: NotificationTypeEnum,
    default: NotificationTypeEnum.TIMESHEET,
  })
  @IsEnum(NotificationTypeEnum, {
    message:
      "NotificationType must be one employee, user, timesheet, workorder, asset, client, designation, department, vendor",
  })
  notificationType: NotificationTypeEnum;

  @ApiProperty({
    type: "enum",
    enum: NotificationChannelEnum,
    default: NotificationChannelEnum.EMAIL,
  })
  @IsEnum(NotificationChannelEnum, {
    message: "NotificationChannelEnum must be one email, in-app, whatsapp",
  })
  notificationChannel: NotificationChannelEnum;

  @ApiProperty({
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.DRAFTED,
  })
  @IsEnum(NotificationStatus, {
    message: "NotificationStatus must be one of active or inactive",
  })
  notificationStatus: NotificationStatus;

  @ApiProperty()
  @IsOptional({ message: "Please enter notification message body" })
  @Trim()
  msgBody: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter eventReason" })
  @Trim()
  eventReason: string;
}

export class NotificationUpdateDto extends NotificationCreateDto {
  // @ApiProperty()
  // @IsNotEmpty()
  // id?: number;
}


enum TestEmailType {
  DAILY = 'daily',
  WEEKLY = 'weekly',
  MONTHLY = 'monthly'
}

export class TestEmailDTO {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter company ID" })
  @Transform(({ value }) => parseInt(value, 10)) // Converts to a number
  companyId: number;

  @ApiProperty({
    type: "enum",
    enum: TestEmailType,
    default: TestEmailType.DAILY,
  })
  @IsNotEmpty({ message: "Please select an email type" })
  @IsEnum(TestEmailType, { message: "Invalid email type" })
  emailType: TestEmailType;
}


