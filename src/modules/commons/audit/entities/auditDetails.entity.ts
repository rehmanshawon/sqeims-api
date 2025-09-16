import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne,
  CreateDateColumn,
} from "typeorm";
import { Transform } from "class-transformer";
import dayjs from "dayjs";
import InvoiceTypeEntity from "src/modules/commons/sqeims-core/entities/invoiceType.entity";
import AuditTrailMasterEntity from "./auditMaster.entity";
import AbstractEntity from "src/common/entities/abstract.entity";
import { ResType } from "../constants/res-type";
import { ActionType } from "../constants/action-type";
import { CommTypes } from "../constants/comm-types";
import { ValidationStatus } from "../constants/validation-status";
import InvoiceEntity from "../../invoice/entities/invoice.entity";
import DepartmentEntity from "../../department/entities/department.entity";
import InvoiceOriginalPayloadEntity from "../../invoice/entities/invoice-original-payload.entity";

@Entity("audit_trail_details")
export default class AuditTrailEntity extends AbstractEntity {
  @CreateDateColumn()
  @Transform(({ value }) => dayjs(value).format("MMM D, YYYY h:mm:ss A"))
  actionTime: Date;

  @Column({ nullable: false, type: "varchar", length: 50 })
  eInvoiceNo: string;

  @Column({ nullable: false })
  @Transform(({ value }) => dayjs(value).format("MMM D, YYYY h:mm:ss A"))
  eInvoiceDate: Date;

  @Column({ unique: false, nullable: true, type: 'text' })
  originalInvRefNo: string[] | string;

  @Column({ nullable: true, type: "longtext" })
  reqResPayload: string;

  @Column({ nullable: true })
  originalContentType: string;

  @Column({ nullable: true, type: "longtext" })
  originalPayload: string;

  @Column({ nullable: true, type: "enum", enum: ResType })
  resType: ResType;

  @Column({ nullable: false, type: "enum", enum: ActionType })
  actionType: ActionType;

  @Column({ nullable: true, type: "enum", enum: CommTypes })
  commTypes: CommTypes;

  @Column({ nullable: true, type: "enum", enum: ValidationStatus })
  validationStatus: ValidationStatus;

  @Column({ nullable: true, type: "text" })
  validationError: string;

  @Column({ nullable: false, type: "boolean",default:false })
  isEmailSent: boolean;

  @ManyToOne(() => InvoiceEntity, (invoice) => invoice.auditTrails)
  @JoinColumn()
  invoice: InvoiceEntity;

  @ManyToOne(() => DepartmentEntity, (department) => department.auditTrail)
  @JoinColumn()
  department: DepartmentEntity;

  @ManyToOne(() => InvoiceTypeEntity, (invoiceType) => invoiceType.invoices)
  @JoinColumn()
  invoiceType: InvoiceTypeEntity;

  @ManyToOne(
    () => AuditTrailMasterEntity,
    (auditmaster) => auditmaster.auditTrailDetails,
  )
  @JoinColumn()
  auditTrailMaster: AuditTrailMasterEntity;

  @ManyToOne(() => InvoiceOriginalPayloadEntity, (invoiceOriginalPayload) => invoiceOriginalPayload.auditTrail, { nullable: true })
  @JoinColumn()
  invoiceOriginalPayload: InvoiceOriginalPayloadEntity | null;

}
