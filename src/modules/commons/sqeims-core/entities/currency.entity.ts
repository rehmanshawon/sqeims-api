import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";

@Entity("core_currency")
export default class CurrencyEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 6, unique: true })
  currencyCode: string;

  @Column({ nullable: false, type: "varchar", length: 300 })
  currencyName: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  // @OneToOne(() => CountryEntity)
  // @JoinColumn()
  // country: CountryEntity;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.invoiceCurrencyCode)
  @JoinColumn()
  invoices: InvoiceEntity[];

  // @OneToMany(() => InvoiceDetailsEntity, (invoice) => invoice.currency)
  // @JoinColumn()
  // invoiceDetails: InvoiceDetailsEntity[];
}
