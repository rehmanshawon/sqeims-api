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

@Entity("buyer")
export default class BuyerEntity extends AbstractEntity {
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

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.buyer)
  @JoinColumn()
  invoices: InvoiceEntity;

  @ManyToOne(() => MSICCodeEntity, (msicCode) => msicCode.buyers)
  @JoinColumn()
  msicCode: MSICCodeEntity;

  @ManyToOne(() => StateEntity, (state) => state.buyers)
  @JoinColumn()
  state: StateEntity;

  @ManyToOne(() => CountryEntity, (country) => country.buyers)
  @JoinColumn()
  country: CountryEntity;
}
