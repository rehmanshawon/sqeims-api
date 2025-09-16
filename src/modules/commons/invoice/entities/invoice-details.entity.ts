import {
  Entity,
  Column,
  JoinColumn,
  ManyToOne,
} from "typeorm";
import InvoiceEntity from "./invoice.entity";
import { AutoMap } from "@nartc/automapper";
import MeasurementEntity from "src/modules/commons/sqeims-core/entities/measurement.entity";
import CountryEntity from "src/modules/commons/sqeims-core/entities/country.entity";
import AbstractEntity from "src/common/entities/abstract.entity";
import ClassificationEntity from "src/modules/commons/sqeims-core/entities/classification.entity";

export enum TaxType {
  SST = "sst",
  WITHHOLDINGTAX = "withholding_tax",
}

export enum PaymentMode {
  CASH = "cash",
  BANKTRANSFER = "bank_transfer",
  CREDITCARD = "credit_card",
  EWALLET = "e_wallet",
}

@Entity("invoice_details")
export default class InvoiceDetailsEntity extends AbstractEntity {
  @AutoMap()
  @Column({ nullable: true, type: "varchar", length: 50 })
  productTariffCode: string;

  @AutoMap()
  @Column({ unique: false, nullable: false, type: "varchar", length: 300 })
  productDescription: string;

  @AutoMap()
  @Column({ nullable: false, type: "integer" })
  quantity: number;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  unitPrice: number;

  @AutoMap()
  @Column({ nullable: true, type: "json" })
  feeChargeDetails: string;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  totalFeeChargeAmount: number;

  @AutoMap()
  @Column({
    nullable: true,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  totalDiscountAmount: number;

  @AutoMap()
  @Column({
    nullable: true, 
    type: "json" 
  })
  totalDiscountDetails: string;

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
  @Column({ nullable: true, type: "json" })
  taxAmountDetails: string;

  @AutoMap()
  @Column({ nullable: true, type: "varchar", length: 50 })
  taxType: string;

  @AutoMap
  ()@Column({ nullable: true, type: "decimal", precision: 10, scale: 2 })
  taxRate: number;

  @AutoMap()
  @Column({
    nullable: true,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  subTotal: number;

  @AutoMap()
  @Column({
    nullable: false,
    type: "numeric",
    precision: 31,
    scale: 4,
    default: 0.0,
  })
  lineTotalExcludingTax: number;

  @ManyToOne(() => InvoiceEntity, (invoice) => invoice.invoiceDetail)
  @JoinColumn()
  invoice: InvoiceEntity;

  @ManyToOne(() => ClassificationEntity,(classification) => classification.invoiceDetails)
  @JoinColumn()
  classification: ClassificationEntity;

  @ManyToOne(() => CountryEntity,(country) => country.invoiceDetails, {nullable: true})
  @JoinColumn()
  originCountry: CountryEntity;

  @ManyToOne(() => MeasurementEntity, (measurement) => measurement.invoiceDetails, {nullable: true})
  @JoinColumn()
  measurement: MeasurementEntity;

}
