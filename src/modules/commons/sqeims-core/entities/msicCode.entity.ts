import { Column, Entity, ManyToOne, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import { JoinColumn } from "typeorm";
import MsicCategoryEntity from "./msicCategory.entity";
import BuyerEntity from "src/modules/commons/invoice/entities/buyer.entity";
import SupplierEntity from "src/modules/commons/invoice/entities/supplier.entity";
import ShippingEntity from "src/modules/commons/invoice/entities/shipping.entity";

// TODO: Yet to be clarified: 1. Need a flattened list of codes

@Entity("core_msic_code")
export default class MSICCodeEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 8, unique: true })
  msicCode: string;

  @Column({ nullable: false, type: "varchar", length: 250 })
  msicDescription: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  // @OneToMany(() => InvoiceEntity, (invoice) => invoice.partyMsicCode)
  // @JoinColumn()
  // invoices: InvoiceEntity[];

  @OneToMany(() => BuyerEntity, (buyer) => buyer.msicCode)
  @JoinColumn()
  buyers: BuyerEntity[];

  @OneToMany(() => SupplierEntity, (supplier) => supplier.msicCode)
  @JoinColumn()
  suppliers: SupplierEntity[];

  @OneToMany(() => ShippingEntity, (shipping) => shipping.msicCode)
  @JoinColumn()
  shippings: ShippingEntity[];

  @ManyToOne(() => MsicCategoryEntity, (category) => category.msicCode)
  @JoinColumn()
  msicCategory: MsicCategoryEntity;
}
