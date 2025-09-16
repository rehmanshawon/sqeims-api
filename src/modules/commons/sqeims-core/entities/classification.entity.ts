import { Column, Entity, JoinColumn, OneToMany } from "typeorm";
import AbstractEntity from "../../../../common/entities/abstract.entity";
import { IsOptional } from "class-validator";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import InvoiceDetailsEntity from "src/modules/commons/invoice/entities/invoice-details.entity";

// TODO: Rename the table to 'Classification' --> Relation: Invoice Details

@Entity("core_classification")
export default class ClassificationEntity extends AbstractEntity {
  
  @Column({ nullable: false, type: "varchar", length: 8, unique: true })
  classificationCode: string;

  @Column({ nullable: false, type: "varchar", length: 250 })
  classificationDescription: string;

  @Column({ nullable: true, type: "text" })
  extraAllowedTexts: string; // JSON string array

  @Column({ nullable: false, type: "boolean", default: true })
  @IsOptional()
  isActive: boolean;

  @OneToMany(
    () => InvoiceEntity,
    (invoice) => invoice.classification,
  )
  @JoinColumn()
  invoice: InvoiceEntity[];

  @OneToMany(() => InvoiceDetailsEntity,(invoiceDetail) => invoiceDetail.classification)
  @JoinColumn()
  invoiceDetails: InvoiceDetailsEntity[];
}
