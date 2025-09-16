import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";

@Entity("core_payment_method")
export default class PaymentMethodEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 8, unique: true })
  paymentMethodCode: string;

  @Column({ nullable: false, type: "varchar", length: 250, unique: true })
  paymentMethodDescription: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.freqOfBilling)
  @JoinColumn()
  invoices: InvoiceEntity[];
}
