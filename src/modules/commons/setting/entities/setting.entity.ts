import { Entity, Column, Index } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";

// export enum SettingStatus {
//     ACTIVE = "active",
//     INACTIVE = "inactive"
// }

@Entity("setting")
export default class SettingEntity extends AbstractEntity {
  @Column({ nullable: false, type: "char", length: 60 })
  @Index({ unique: true })
  key: string;

  @Column({ nullable: false, type: "text" })
  val: string;
}
