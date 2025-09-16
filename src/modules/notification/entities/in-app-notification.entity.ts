import { Entity, Column, ManyToOne } from "typeorm";
import AbstractEntity from "../../../common/entities/abstract.entity";
import UserEntity from "../../users/entities/user.entity";

@Entity("in_app_notification")
export default class InAppNotificationEntity extends AbstractEntity {
  @Column({
    default: false
  })
  isRead: boolean;

  @Column({ nullable: false, type: "text" })
  title: string;

  @Column({ nullable: false, type: "text" })
  description: string;

  @ManyToOne(() => UserEntity, (user) => user.notifications)
  receiver: UserEntity;
}
