import { Entity, Column, ManyToMany, Index } from "typeorm";
import AbstractEntity from "../../../common/entities/abstract.entity";
import RoleEntity from "./role.entity";

export enum PermissionStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

export enum PermissionResource {
  AUTH = "auth",
  CORE = "core", //only for SuperUser Role;
  PARTY = "party",
  INVOICE = "invoice",
  DEBIT_NOTE = "debit-note",
  CREDIT_NOTE = "credit-note",
  REFUND_NOTE = "refund-note",
  PERMISSION = "permission",
  PROFILE = "profile",
  ROLE = "role",
  SETTING = "setting",
  USER = "user",
  USER_SUPER_ADMIN = "user-super-admin",
  SQ_SYSTEM_ADMIN = "sq-system-admin",
  SUPER_USER = "super-user",
  USER_ADMIN = "user-admin",
  DASHBOARD = "dashboard",
  DEPARTMENT = "department",
  INFORMATION_CENTER = "information-center",
  NOTIFICATION = "notification",
  AUDIT_TRAIL = "audit-trail",
  ADMINISTRATOR = "administrator",
  MANUAL_UPLOAD_INVOICE="manual_upload_invoice",
  EXPORT_INVOICE = "export_invoice",
  TAXATION = "taxation",
}

export enum PermissionAction {
  READ = "read",
  CREATE = "create",
  UPDATE = "update",
  DELETE = "delete",
}

export enum PermissionPossession {
  ANY = "any",
  OWN = "own",
}

@Entity("permission")
export default class PermissionEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 50 })
  @Index({ unique: true })
  title: string;

  @Column({
    nullable: false,
    type: "enum",
    enum: PermissionResource,
    default: PermissionResource.CORE,
  })
  resource: PermissionResource;

  @Column({
    nullable: false,
    type: "enum",
    enum: PermissionAction,
    default: PermissionAction.READ,
  })
  action: PermissionAction;

  @Column({
    nullable: false,
    type: "enum",
    enum: PermissionPossession,
    default: PermissionPossession.ANY,
  })
  possession: PermissionPossession;

  @Column({ nullable: false, type: "varchar", length: 50, default: "*" })
  attributes: string;

  @Column({
    nullable: false,
    type: "enum",
    enum: PermissionStatus,
    default: PermissionStatus.ACTIVE,
  })
  permissionStatus: PermissionStatus;

  @ManyToMany(() => RoleEntity, (role) => role.permissions)
  // @JoinTable()
  roles: RoleEntity[];
}
