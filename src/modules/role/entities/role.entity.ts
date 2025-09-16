import {
  Entity,
  Column,
  JoinColumn,
  OneToMany,
  ManyToMany,
  JoinTable,
  ManyToOne,
} from "typeorm";
import AbstractEntity from "../../../common/entities/abstract.entity";
import PermissionEntity from "./permission.entity";
import UserEntity from "../../users/entities/user.entity";

export enum RoleStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

@Entity("role")
export default class RoleEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 50 })
  title: string;

  @Column({
    nullable: false,
    type: "enum",
    enum: RoleStatus,
    default: RoleStatus.ACTIVE,
  })
  roleStatus: RoleStatus;

  @Column({ nullable: true, type: "int" })
  parentId: number;

  @ManyToMany(() => UserEntity, (user) => user.roles)
  // @JoinTable()
  users: UserEntity[];

  @ManyToMany(() => PermissionEntity, (permission) => permission.roles)
  @JoinTable()
  permissions: PermissionEntity[];


  @ManyToOne(() => RoleEntity, role => role.children)
  @JoinColumn({ name: 'parentId' })
  parent: RoleEntity;

  // One role can have multiple child roles
  @OneToMany(() => RoleEntity, role => role.parent)
  children: RoleEntity[];

  // @OneToMany(
  //   () => WorkflowPolicyEntity,
  //   (workflowPolicy) => workflowPolicy.role,
  // )
  // @JoinColumn()
  // workflowPolicies: WorkflowPolicyEntity[];
}
