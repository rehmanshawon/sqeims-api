import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import BuyerEntity from "src/modules/commons/invoice/entities/buyer.entity";
import SupplierEntity from "src/modules/commons/invoice/entities/supplier.entity";
import ShippingEntity from "src/modules/commons/invoice/entities/shipping.entity";
import InvoiceDetailsEntity from "src/modules/commons/invoice/entities/invoice-details.entity";
import DepartmentEntity from "../../department/entities/department.entity";
import StateEntity from "./state.entity";

@Entity("core_country")
export default class CountryEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 6, unique: true })
  countryCode: string;

  @Column({ nullable: false, type: "varchar", length: 50, unique: true })
  countryName: string;

  @Column({ nullable: true, type: "varchar", length: 50, unique: true })
  isoCode: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  // @OneToOne(() => CurrencyEntity)
  // @JoinColumn()
  // country: CurrencyEntity;

  @OneToMany(() => InvoiceEntity, (invoice) => invoice.country)
  @JoinColumn()
  invoices: InvoiceEntity[];

  @OneToMany(() => BuyerEntity, (buyer) => buyer.country)
  @JoinColumn()
  buyers: BuyerEntity[];

  @OneToMany(() => SupplierEntity, (supplier) => supplier.country)
  @JoinColumn()
  suppliers: SupplierEntity[];

  @OneToMany(() => ShippingEntity, (shipping) => shipping.country)
  @JoinColumn()
  shippings: ShippingEntity[];

  @OneToMany(() => DepartmentEntity, (department) => department.country)
  @JoinColumn()
  departments: DepartmentEntity[];

  @OneToMany(() => InvoiceDetailsEntity, (invoicedetails) => invoicedetails.originCountry)
  @JoinColumn()
  invoiceDetails: InvoiceDetailsEntity[];

  @OneToMany(() => StateEntity, (state) => state.country)
  @JoinColumn()
  state: StateEntity[];

}
