export enum NotificationTypeEnum {
  EMPLOYEE = "employee",
  USER = "user",
  TIMESHEET = "timesheet",
  WORKORDER = "workorder",
  ASSET = "asset",
  CLIENT = "client",
  DESIGNATION = "designation",
  DEPARTMENT = "department",
  VENDOR = "vendor",
}

export enum NotificationEventEnum {
  ON_UNKNOWN = "on-unknown",
  ON_TIMESHEET_NOTSUBMIT = "on-ts-notsubmit",
  ON_TIMESHEET_NOTAPPROVED = "on-ts-notapproved",
  ON_TIMESHEET_APPROVED = "on-ts-approved",
  ON_TIMESHEET_REJECTED = "on-ts-rejected",
  ON_EMPLOYEE_SUSPENDED = "on-emp-suspended", //on employee inactive after active
  ON_EMPLOYEE_ONBOARD_APPROVED = "on-emp-onbrd-approved",
  ON_EMPLOYEE_ONBOARD_REJECTED = "on-emp-onbrd-rejected",
  ON_EMPLOYEE_OFFBOARD_APPROVED = "on-emp-offbrd-approved",
  ON_EMPLOYEE_OFFBOARD_REJECTED = "on-emp-offbrd-rejected",
  ON_EMPLOYEE_FORGOT_PASSWORD = "on-emp-forgot-password",
  ON_WORKORDER_EXPIRED = "on-wo-expired",
  ON_WORKORDER_SUSPENDED = "on-wo-suspended",
  ON_USER_PASSWORD_CHANGED = "on-usr-password-changed",
}

export enum NotificationChannelEnum {
  EMAIL = "email",
  IN_APP = "in-app",
  WHATSAPP = "whatsapp",
}

export enum NotificationStatus {
  READ = "read",
  UNREAD = "unread",
  DRAFTED = "drafted",
  SCHEDULED = "scheduled",
  SENT = "sent",
  ABANDONED = "abandoned",
  SENT_FAILED = "sent-failed",
}

export enum NotificationPriorityEnum {
  URGENT = "urgent",
  IMPORTANT = "important",
  HIGH = "high",
  MEDIUM = "medium",
  LOW = "low",
}
