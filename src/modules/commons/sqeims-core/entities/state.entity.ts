import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import BuyerEntity from "src/modules/commons/invoice/entities/buyer.entity";
import SupplierEntity from "src/modules/commons/invoice/entities/supplier.entity";
import ShippingEntity from "src/modules/commons/invoice/entities/shipping.entity";
import DepartmentEntity from "../../department/entities/department.entity";
import CountryEntity from "./country.entity";
import CityEntity from "./city.entity";

@Entity("core_state")
export default class StateEntity {
  @PrimaryGeneratedColumn()
  id: number;
  
  @Column({ nullable: true, type: "varchar", length: 6, unique: false })
  stateCode: string;

  @Column({ nullable: true, type: "varchar", length: 150, unique: false })
  stateName: string;

  @Column({ nullable: true, type: "varchar", length: 50, unique: false })
  isoCode: string;

  @Column({ nullable: true, type: "varchar", length: 50, unique: false })
  countryCode: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  @OneToMany(() => BuyerEntity, (buyer) => buyer.state)
  @JoinColumn()
  buyers: BuyerEntity[];

  @OneToMany(() => SupplierEntity, (supplier) => supplier.state)
  @JoinColumn()
  suppliers: SupplierEntity[];

  @OneToMany(() => DepartmentEntity, (department) => department.state)
  @JoinColumn()
  departments: DepartmentEntity[];

  @OneToMany(() => ShippingEntity, (shipping) => shipping.state)
  @JoinColumn()
  shippings: ShippingEntity[];

  @ManyToOne(() => CountryEntity, (country) => country.departments)
  @JoinColumn()
  country: CountryEntity;

  @OneToMany(() => CityEntity, (city) => city.state)
  @JoinColumn()
  city: CityEntity[];
}
