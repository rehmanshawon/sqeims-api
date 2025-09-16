import { Entity, Column, JoinColumn, OneToMany, ManyToOne, ManyToMany, Unique } from "typeorm";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import AuditTrailEntity from "src/modules/commons/audit/entities/auditDetails.entity";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import AbstractEntity from "src/common/entities/abstract.entity";
import UserEntity from "src/modules/users/entities/user.entity";
import StateEntity from "../../sqeims-core/entities/state.entity";
import CountryEntity from "../../sqeims-core/entities/country.entity";
import { TemplateCodeEnum } from "./enum/template-code.enum";
import CityEntity from "../../sqeims-core/entities/city.entity";
import DataMappingEntity from "../../../data_mapping/entities/data-mapping.entity";

export enum DepartmentStatus {
  ACTIVE = "active",
  INACTIVE = "inactive",
}

@Entity("department")
export default class DepartmentEntity extends AbstractEntity {
  @Column({ nullable: false, unique: true, type: "varchar", length: 100 })
  name: string;

  @Column({ unique: true, nullable: true, type: "varchar", length: 200 })
  companyCode: string;

  @Column({ unique: true, nullable: true, type: "varchar", length: 50 })
  email: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  phone: string;

  @Column({ nullable: false, type: "varchar", length: 50 })
  TIN: string;

  @Column({ nullable: false, type: "boolean", default: false })
  isTINVerifiyed: boolean;

  @Column({ nullable: false, type: "boolean", default: false })
  isIRBMEndorsed: boolean;

  @Column({ nullable: true, type: "varchar", length: 50 })
  sstRegNo: string;

  @Column({ nullable: true, type: "varchar", length: 50 })
  ttRegNo: string;

  @Column({ nullable: true, type: "varchar", length: 50 })
  bizRegNo: string;

  @Column({ nullable: true, type: "varchar", length: 50 })
  bizRegNo2: string;

  @Column({ nullable: true, type: "varchar", length: 100 })
  miscCode: string;

  @Column({ nullable: true, type: "varchar", length: 300 })
  bizActivityDes: string;

  @Column({ nullable: true, type: "varchar", length: 50 })
  bankAccNo: string;

  @Column({ nullable: true, type: "varchar", length: 100 })
  website: string;

  // @Column({ nullable: false, type: "varchar", length: 300 })
  // officeAddress: string;

  @Column({ nullable: false, type: "varchar", length: 300 })
  addressLine1: string;

  @Column({ nullable: true, type: "varchar", length: 300 })
  addressLine2: string;

  @Column({ nullable: true, type: "varchar", length: 300 })
  addressLine3: string;

  @Column({ nullable: true, type: "varchar", length: 300 })
  postCode: string;

  // @Column({ nullable: true, type: "varchar", length: 300 })
  // city: string;

  // @Column({
  //   nullable: true,
  //   type: "varchar",
  //   unique: false,
  //   length: 350,
  // })
  // issuerDigitalSignature: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  inbound: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  outbound: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  logs: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  processing: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  backup: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  archive: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  outboundJson: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  outboundPdf: string;

  @Column({ type: 'json', nullable: true })
  originalPayloadMapper: Record<string, any>;
  
  @Column({ nullable: true, type: "varchar", length: 500 })
  clientOutbound: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  clientOutboundPdf: string;

  @Column({ nullable: true, type: "varchar", length: 500 })
  clientOutboundJson: string;

  @ManyToMany(() => UserEntity, (user) => user.departments)
  users: UserEntity[];

  @OneToMany(() => AuditTrailMasterEntity, (audit) => audit.department)
  @JoinColumn()
  masterAuditTrail: AuditTrailMasterEntity;

  @OneToMany(() => AuditTrailEntity, (audit) => audit.department)
  @JoinColumn()
  auditTrail: AuditTrailEntity;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.department)
  invoices: InvoiceEntity[];

  @OneToMany(() => DataMappingEntity, (dm) => dm.dataMappingType)
  @JoinColumn()
  dataMapping: DataMappingEntity[];

  @ManyToOne(() => StateEntity, (state) => state.departments)
  @JoinColumn()
  state: StateEntity;

  @ManyToOne(() => CityEntity, (city) => city.departments)
  @JoinColumn()
  city: CityEntity;

  @ManyToOne(() => CountryEntity, (country) => country.departments)
  @JoinColumn()
  country: CountryEntity;

  @Column({
    unique: false,
    nullable: false,
    type: "enum",
    enum: TemplateCodeEnum,
    default: TemplateCodeEnum.PLAIN,
  })
  templateCode: TemplateCodeEnum;

  @Column({
    nullable: true,
    type: "json"
  })
  settings: Record<string, any>;

  @Column({ nullable: true, type: "longtext" })
  logoUrl: string;

}
