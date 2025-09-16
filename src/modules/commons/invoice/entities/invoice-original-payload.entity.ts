import {
    Entity,
    Column,
    JoinColumn,
    OneToMany,
  } from "typeorm";
  import AbstractEntity from "src/common/entities/abstract.entity";
import { Source } from "./enum/source.enum";
import { AutoMap } from "@nartc/automapper";
import AuditTrailEntity from "../../audit/entities/auditDetails.entity";
  @Entity("invoice_original_payload")
  export default class InvoiceOriginalPayloadEntity extends AbstractEntity {
  
    @Column({ nullable: false, type: "varchar", length: 50 })
    eInvoiceNo: string;
    
    @Column({ nullable: true, type: "longtext" })
    originalPayload: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50, default: Source.API })
    source: string;

    @Column({ nullable: true, type: "varchar", length: 500, default: null })
    fileName: string;

    @OneToMany(() => AuditTrailEntity, (audit) => audit.invoiceOriginalPayload, { nullable: true })
    @JoinColumn()
    auditTrail: AuditTrailEntity[] | null;
  
  }
