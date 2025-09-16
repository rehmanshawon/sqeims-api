import {
  NotificationTypeEnum,
  NotificationChannelEnum,
  NotificationPriorityEnum,
  NotificationStatus,
  NotificationEventEnum,
} from "../../../common/constants/notification-types";
import { Entity, Column, ManyToOne, JoinColumn } from "typeorm";
import AbstractEntity from "../../../common/entities/abstract.entity";
import UserEntity from "../../users/entities/user.entity";

@Entity("notification")
export default class NotificationEntity extends AbstractEntity {
  @Column({
    nullable: true,
    type: "enum",
    enum: NotificationPriorityEnum,
    default: NotificationPriorityEnum.LOW,
  })
  priorityNo: NotificationPriorityEnum;

  @ManyToOne(() => UserEntity, (user) => user.ntfSenders)
  @JoinColumn()
  sender: UserEntity;

  @ManyToOne(() => UserEntity, (user) => user.ntfReceivers)
  @JoinColumn()
  receiver: UserEntity;

  @Column({
    nullable: true,
    type: "enum",
    enum: NotificationEventEnum,
    default: NotificationEventEnum.ON_UNKNOWN,
  })
  notificationEvent: NotificationEventEnum;

  @Column({
    nullable: true,
    type: "enum",
    enum: NotificationTypeEnum,
    default: NotificationTypeEnum.TIMESHEET,
  })
  notificationType: NotificationTypeEnum;

  @Column({
    nullable: true,
    type: "enum",
    enum: NotificationChannelEnum,
    default: NotificationChannelEnum.EMAIL,
  })
  notificationChannel: NotificationChannelEnum;

  @Column({
    nullable: true,
    type: "enum",
    enum: NotificationStatus,
    default: NotificationStatus.DRAFTED,
  })
  notificationStatus: NotificationStatus;

  @Column({ nullable: false, type: "text" })
  msgBody: string;

  @Column({ nullable: false, type: "datetime", default: () => "NOW()" })
  ntfCreatedAt: string;

  @Column({ nullable: true, type: "varchar", length: 100 })
  eventReason: string;

  @ManyToOne(() => UserEntity, (user) => user.notifications)
  user: UserEntity;
}

// Still receive notification if the system checks and
// verifies if the notification is still relevant to the user
