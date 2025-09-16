import {
  Entity,
  Column,
  JoinColumn,
  OneToMany,
  ManyToOne,
} from "typeorm";
import { PartyIdentificationType, PartyType } from "src/common/constants/party-type";
import CountryEntity from "src/modules/commons/sqeims-core/entities/country.entity";
import StateEntity from "src/modules/commons/sqeims-core/entities/state.entity";
import AbstractEntity from "src/common/entities/abstract.entity";
import InvoiceEntity from "./invoice.entity";
import MSICCodeEntity from "src/modules/commons/sqeims-core/entities/msicCode.entity";

@Entity("supplier")
export default class SupplierEntity extends AbstractEntity {
  @Column({ unique: false, nullable: true, type: "varchar", length: 150 })
  TIN: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  registrationNo: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  mykadIdNo: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  passportNumber: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  armyNumber: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  sstRegistrationNumber: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  tourismTaxRegistrationNumber: string;

  @Column({ unique: false, nullable: false, type: "varchar", length: 300 })
  name: string;

  @Column({ unique: false, nullable: false, type: "varchar", length: 300 })
  addressLine1: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  addressLine2: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  addressLine3: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  postCode: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  city: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  email: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
  contactNumber: string;

  @Column({
    nullable: false,
    type: "enum",
    enum: PartyType,
    default: PartyType.BUSINESS,
  })
  type: PartyType;

  @Column({
    nullable: false,
    type: "enum",
    enum: PartyIdentificationType,
    default: PartyIdentificationType.BUSINESS,
  })
  partyIdentificationType: PartyIdentificationType;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  businessActivityDescription: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  additionalAccountID: string;

  @Column({ unique: false, nullable: true, type: "varchar", length: 300 })
  additionalAccountName: string;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.supplier)
  @JoinColumn()
  invoices: InvoiceEntity;

  @ManyToOne(() => MSICCodeEntity, (msicCode) => msicCode.suppliers)
  @JoinColumn()
  msicCode: MSICCodeEntity;

  @ManyToOne(() => StateEntity, (state) => state.suppliers)
  @JoinColumn()
  state: StateEntity;

  @ManyToOne(() => CountryEntity, (country) => country.suppliers)
  @JoinColumn()
  country: CountryEntity;
}
