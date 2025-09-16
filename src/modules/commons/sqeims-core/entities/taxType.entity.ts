import { Column, Entity } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";

@Entity("core_tax_type")
export default class TaxTypeEntity extends AbstractEntity {
  @Column({ nullable: false, type: "varchar", length: 8, unique: true })
  taxTypeCode: string;

  @Column({ nullable: false, type: "varchar", length: 250 })
  taxTypeDescription: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;
}
