import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";

@Entity("core_freq_of_bill_type")
export default class FreqOfBillTypeEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 8, unique: true })
  freqOfBillTypeCode: string;

  @Column({ nullable: false, type: "varchar", length: 2050 })
  freqOfBillTypeDescription: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.freqOfBilling)
  @JoinColumn()
  invoices: InvoiceEntity[];
}
