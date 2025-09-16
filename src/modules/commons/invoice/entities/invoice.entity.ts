import { AutoMap } from "@nartc/automapper";
import AbstractEntity from "src/common/entities/abstract.entity";
import ClassificationEntity from "src/modules/commons/sqeims-core/entities/classification.entity";
import CountryEntity from "src/modules/commons/sqeims-core/entities/country.entity";
import CurrencyEntity from "src/modules/commons/sqeims-core/entities/currency.entity";
import FreqOfBillTypeEntity from "src/modules/commons/sqeims-core/entities/freqOfBill.entity";
import InvoiceTypeEntity from "src/modules/commons/sqeims-core/entities/invoiceType.entity";
import PaymentMethodEntity from "src/modules/commons/sqeims-core/entities/paymentMethod.entity";
import { Column, Entity, JoinColumn, JoinTable, ManyToMany, ManyToOne, OneToMany, OneToOne } from "typeorm";
import AuditTrailEntity from "../../audit/entities/auditDetails.entity";
import DepartmentEntity from "../../department/entities/department.entity";
import { ActivityType } from "../constants/activity-type";
import { EInvoiceStatus } from "../constants/e-invoice-status";
import BuyerEntity from "./buyer.entity";
import { Incoterms } from "./enum/incoterms.enum";
import { Source } from "./enum/source.enum";
import InvoiceDetailsEntity from "./invoice-details.entity";
import ShippingEntity from "./shipping.entity";
import SupplierEntity from "./supplier.entity";
import InvoiceExtraFiledsEntity from "./invoice-extra-field.entity";

@Entity("invoice")
export default class InvoiceEntity extends AbstractEntity {
  @AutoMap()
  @Column({ unique: false, type: "varchar", length: 51 })
  eInvoiceNo: string;

  @Column({ nullable: false, type: "varchar", unique: true, length: 50 })
  eInvoiceNoYear: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  originaleInvoiceNo: string;

  @ManyToOne(() => InvoiceEntity, (invoice) => invoice.childInvoices)
  @JoinColumn()
  parentInvoice: InvoiceEntity;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.parentInvoice)
  childInvoices: InvoiceEntity[];

  @AutoMap()
  @Column({ nullable: false, type: "date" })
  eInvoiceDate: Date;

  @AutoMap()
  @Column({ type: 'varchar', nullable: false, length: 9 })
  eInvoiceTime: string;

  @AutoMap()
  @Column({ nullable: true })
  invoiceDate: Date;

  @Column({ unique: false, nullable: true, type: "varchar", length: 26 })
  IrbmSubmissionUID: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 26 })
  IrbmUIN: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 60 })
  IrbmLongID: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  irbmStatus: string;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  totalExcludingTax: number;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  totalIncludingTax: number;

  @AutoMap()
  @Column({ nullable: false, type: "varchar", length: 50 })
  invoiceVersion: string;

  @Column({ nullable: true })
  validatedDateTime: Date;

  @Column({ nullable: false, type: "boolean", default: false })
  isCanceledOrRejected: boolean;

  @Column({ unique: false, nullable: true, type: "varchar", length: 26 })
  origIrbmUIN: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  origIrbmStatus: string;

  // @Column({ unique: false, nullable: true, type: 'json' })
  // originalInvRefNo: string[] | string;

  @Column({ nullable: true })
  origValidatedDateTime: Date;

  @Column({ nullable: true, type: "varchar", length: 250 })
  qrCodeLink: string;

  @Column({
    nullable: true,
    type: "varchar",
    unique: false,
    length: 350,
  })
  issuerDigitalSignature: string;

  @Column({
    unique: false,
    nullable: false,
    type: "enum",
    enum: ActivityType,
    default: ActivityType.ISSUE,
  })
  origAction: ActivityType;

  @ManyToOne(() => InvoiceTypeEntity, (invoiceType) => invoiceType.invoices)
  @JoinColumn()
  invoiceType: InvoiceTypeEntity;

  @Column({
    unique: false,
    nullable: false,
    type: "enum",
    enum: ActivityType,
    default: ActivityType.ISSUE,
  })
  action: ActivityType;

  @Column({
    unique: false,
    nullable: false,
    type: "enum",
    enum: EInvoiceStatus,
    default: EInvoiceStatus.PASSED,
  })
  eInvoiceStatus: EInvoiceStatus;

  @AutoMap()
  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  invoicePurpose: string;

  @AutoMap()
  @Column({ unique: false, nullable: true, type: "varchar", length: 50, default: Source.API })
  source: string;

  @AutoMap()
  @Column({ unique: false, nullable: true, type: "json" })
  sftpData: string;

  @ManyToOne(() => CurrencyEntity, (currency) => currency.invoices)
  @JoinColumn()
  invoiceCurrencyCode: CurrencyEntity;

  @AutoMap()
  @Column({ unique: false, nullable: true, type: "date" })
  billingStartDate: Date;

  @AutoMap()
  @Column({ unique: false, nullable: true, type: "date" })
  billingEndDate: Date;

  @AutoMap()
  @Column({
    nullable: true,
    type: "numeric",
    precision: 12,
    scale: 8,
    default: 0.0,
  })
  exchangeRate: string;

  @Column({ nullable: false, type: "boolean", default: false })
  isSelfInvoice: boolean;

  @ManyToOne(
    () => PaymentMethodEntity,
    (paymentMethod) => paymentMethod.invoices,
  )
  @JoinColumn()
  paymentMode: PaymentMethodEntity;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  paymentTerms: string;

  @Column({ unique: false, type: "decimal", nullable: true })
  prepaymentAmount: number | null;

  @Column({ unique: false, type: "date", nullable: true })
  prepaymentDate: Date | null;

  @Column({ unique: false, type: "varchar", nullable: true })
  prepaymentTime: string | null;

  @Column({ unique: true, type: "varchar", length: 150, nullable: true })
  prepaymentReferenceNumber: string | null;


  @Column({ unique: false, nullable: true, type: "varchar", length: 150 })
  bankAccountNumber: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 150 })
  billRefNumber: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 12 })
  referenceNoOfCustom: string;


  @ManyToOne(() => FreqOfBillTypeEntity, (freq) => freq.invoices)
  @JoinColumn()
  freqOfBilling: FreqOfBillTypeEntity;

  @Column({
    unique: false,
    nullable: true,
    type: "enum",
    enum: Incoterms,
  })
  incoterms: Incoterms;

  @Column({
    unique: false,
    nullable: true,
    type: "text",
  })
  reason: string;

  @Column({ nullable: false, type: "boolean", default: false })
  isSST: boolean;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  subTotal: number;

  @AutoMap()
  @Column({
    nullable: true,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  amountExemptedTax: number;

  @AutoMap()
  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  detailsOfTaxExemtion: string;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  taxAmount: number;

  @AutoMap()
  @Column({
    nullable: true,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  totalAdditionalDiscountAmount: number;

  @AutoMap()
  @Column({ nullable: true, type: "json" })
  totalAdditionalDiscountDetails: string;

  @AutoMap()
  @Column({
    nullable: true,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  roundingAmount: number

  @AutoMap()
  @Column({ nullable: true, type: "json" })
  feeChargeDetails: string;

  @AutoMap()
  @Column({ nullable: true, type: "integer", default: 0 })
  totalFeeChargeAmount: number;

  @AutoMap()
  @Column({ nullable: true, type: "json" })
  refNoOfCustomForm_1_9_etc: string;

  @AutoMap()
  @Column({ nullable: true, type: "json" })
  freeTradeAgreement: string;

  @AutoMap()
  @Column({ nullable: true, type: "json" })
  refNoOfCustomForm_2: string;

  @OneToMany(() => InvoiceDetailsEntity, (details) => details.invoice, {
    cascade: true,
  })
  @JoinColumn()
  invoiceDetail: InvoiceDetailsEntity[];

  @ManyToOne(() => BuyerEntity, (buyer) => buyer.invoices)
  @JoinColumn()
  buyer: BuyerEntity;

  @ManyToOne(() => ShippingEntity, (shipping) => shipping.invoices)
  @JoinColumn()
  shippingDetails: ShippingEntity;

  @ManyToOne(() => SupplierEntity, (supplier) => supplier.invoices)
  @JoinColumn()
  supplier: SupplierEntity;

  // @ManyToOne(() => TaxTypeEntity, (taxType) => taxType.invoices)
  // @JoinColumn()
  // taxType: TaxTypeEntity;

  @ManyToOne(() => CountryEntity, (country) => country.invoices)
  @JoinColumn()
  country: CountryEntity;

  @OneToMany(() => AuditTrailEntity, (audit) => audit.invoice)
  auditTrails: AuditTrailEntity;

  @ManyToOne(() => DepartmentEntity, (department) => department.invoices)
  @JoinColumn()
  department: DepartmentEntity;

  @ManyToOne(
    () => ClassificationEntity,
    (classification) => classification.invoice,
  )
  @JoinColumn()
  classification: ClassificationEntity;

  @OneToOne(() => InvoiceExtraFiledsEntity, (extraFields) => extraFields.invoice)
  @JoinColumn()
  extraFields: InvoiceExtraFiledsEntity;

  @Column({
    nullable: false,
    type: "decimal",
    precision: 31,
    scale: 4
  })
  totalPayableAmount: number;

  @Column({
    nullable: true,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  totalNetAmount: number;

  @AutoMap()
  @Column({ nullable: true, type: "varchar", length: 300 })
  refundNoteReason: string;

  @Column({ nullable: false, type: "boolean", default: false })
  isGeneratedPdf: boolean;

  @Column({ nullable: false, type: "boolean", default: false })
  isGeneratedOutboundJson: boolean;


  @ManyToMany(() => InvoiceEntity, invoice => invoice.cnDnRnInvoices, { createForeignKeyConstraints: false })
  @JoinTable({ name: 'invoice_vs_invoice' })
  originalInvoices: InvoiceEntity[];

  @ManyToMany(() => InvoiceEntity, invoice => invoice.originalInvoices, { onDelete: "CASCADE" })
  cnDnRnInvoices: InvoiceEntity[];

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 14,
    scale: 4,
    default: 0.0,
  })
  hitCount: number;

  @Column({ nullable: true })
  nextHitDateTime: Date;
}

