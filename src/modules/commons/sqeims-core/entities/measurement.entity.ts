import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceDetailsEntity from "src/modules/commons/invoice/entities/invoice-details.entity";

@Entity("core_measurement")
export default class MeasurementEntity extends AbstractEntity {

  @Column({ nullable: false, type: "varchar", length: 3, unique: true })
  measurementCode: string;

  @Column({ nullable: false, type: "varchar", length: 150 })
  measurementName: string;

  @Column({ nullable: true, type: "varchar", length: 550 })
  measurementDescription: string;

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  @OneToMany(() => InvoiceDetailsEntity, (invoiceDetail) => invoiceDetail.measurement)
  @JoinColumn()
  invoiceDetails: InvoiceDetailsEntity[];

}
