import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from "typeorm";
import { Transform } from "class-transformer";
import dayjs from "dayjs";
import AuditTrailEntity from "./auditDetails.entity";
import AbstractEntity from "src/common/entities/abstract.entity";
import InvoiceEntity from "../../invoice/entities/invoice.entity";
import DepartmentEntity from "../../department/entities/department.entity";

@Entity("audit_trail_master")
export default class AuditTrailMasterEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 50 })
  eInvoiceNo: string;

  @Column({ nullable: false })
  @Transform(({ value }) => dayjs(value).format("MMM D, YYYY h:mm:ss A"))
  eInvoiceDate: Date;

  @Column({ nullable: true })
  @Transform(({ value }) => dayjs(value).format("MMM D, YYYY h:mm:ss A"))
  receivedDate: Date;

  // todo: these fields (submitted date, rejected date, validated date, invalid date)  are comming;

  @Column({ nullable: false, type: "varchar", unique: true, length: 50 })
  eInvoiceNoYear: string;

  @ManyToOne(() => InvoiceEntity, (invoice) => invoice.auditTrails)
  @JoinColumn()
  invoice: InvoiceEntity;

  @OneToMany(
    () => AuditTrailEntity,
    (auditDetails) => auditDetails.auditTrailMaster,
    {
      cascade: true,
      onDelete: "CASCADE",
      onUpdate: "CASCADE",
    },
  )
  auditTrailDetails: AuditTrailEntity[];

  @OneToOne(() => AuditTrailEntity, {
    cascade: true,
    onDelete: "CASCADE",
    onUpdate: "CASCADE",
  })
  @JoinColumn()
  lastAuditTrailDetail: AuditTrailEntity;

  @ManyToOne(
    () => DepartmentEntity,
    (department) => department.masterAuditTrail,
  )
  @JoinColumn()
  department: DepartmentEntity;
}
