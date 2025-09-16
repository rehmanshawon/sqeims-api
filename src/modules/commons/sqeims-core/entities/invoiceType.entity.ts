import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";

@Entity("core_invoice_type")
export default class InvoiceTypeEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 8, unique: true })
  invoiceTypeCode: string;

  @Column({ nullable: false, type: "varchar", length: 50 })
  invoiceTypeExample: string; // TODO: Should be changed to 'description'

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.invoiceType)
  @JoinColumn()
  invoices: InvoiceEntity[];
}
