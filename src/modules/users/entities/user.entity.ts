import {
  Entity,
  Column,
  ManyToMany,
  JoinColumn,
  OneToMany,
  JoinTable,
  ManyToOne,
} from "typeorm";
import AbstractEntity from "../../../common/entities/abstract.entity";
import ResourceEntity from "../../resource/entities/resource.entity";
import RoleEntity from "../../role/entities/role.entity";
import NotificationEntity from "../../notification/entities/notification.entity";
import DepartmentEntity from "src/modules/commons/department/entities/department.entity";
import UserAuthToken from "../../auth/entities/user-auth-token.entity";
@Entity("user")
export default class UserEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 50 })
  firstName: string;

  @Column({ nullable: true, type: "varchar", length: 50 })
  lastName: string;

  @Column({ unique: true, nullable: true, type: "varchar", length: 50 })
  //@Index({ unique: true })
  email: string;

  @Column({ nullable: true, type: "varchar", length: 50 })
  phone: string;

  // @Column({ unique: true, nullable: true, type: 'varchar', length: 100 })
  // username: string;

  @Column({ nullable: false, type: "varchar", length: 100, select: false })
  password: string;

  // @Column({ nullable: false, type: "varchar", length: 500, select: false })
  // rawPassword: string;

  // @OneToMany(() => Address, address => address.user)
  // @JoinColumn()
  // addresses: Address[];

  @Column({ nullable: false, type: "boolean", default: false })
  isEmailVerified: boolean;

  @Column({ nullable: false, type: "boolean", default: false })
  isPhoneVerified: boolean;

  @Column({
    nullable: true,
    type: "varchar",
    length: 32,
    default: null,
    select: false,
  })
  passwordResetKey: string;

  @Column({
    nullable: true,
    type: "varchar",
    length: 100,
    default: null,
    select: false,
  })
  passwordResetToken: string;

  @Column({ nullable: true, type: "datetime", default: null, select: false })
  passwordResetAt: Date;

  // Define a one-to-many relation with the UserAuthToken table
  @OneToMany(() => UserAuthToken, (userAuthToken) => userAuthToken.user, { cascade: true })
  tokens: UserAuthToken[];

  //Virtual column (1-to-M)
  @OneToMany(() => ResourceEntity, (resource) => resource.uploadedBy)
  @JoinColumn()
  resources: ResourceEntity[];

  //Virtual column (1-to-M)
  @OneToMany(() => NotificationEntity, (ntf) => ntf.sender)
  @JoinColumn()
  ntfSenders: NotificationEntity[];

  //Virtual column (1-to-M)
  @OneToMany(() => NotificationEntity, (ntf) => ntf.receiver)
  @JoinColumn()
  ntfReceivers: NotificationEntity[];

  @ManyToMany(() => RoleEntity, (role) => role.users)
  @JoinTable()
  roles: RoleEntity[];

  //notifications
  @OneToMany(() => NotificationEntity, (ntf) => ntf.user)
  notifications: NotificationEntity[];

  @ManyToMany(() => DepartmentEntity, (dept) => dept.users)
  @JoinTable()
  departments: DepartmentEntity[];
}
