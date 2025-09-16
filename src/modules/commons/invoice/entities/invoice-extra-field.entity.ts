import { AutoMap } from "@nartc/automapper";
import { Column, Entity, OneToOne, JoinColumn, PrimaryGeneratedColumn } from "typeorm";
import InvoiceEntity from "./invoice.entity"

@Entity("invoice_extra_fields")
export default class InvoiceExtraFiledsEntity {

    @PrimaryGeneratedColumn()
    id: number;

    @Column({ nullable: true })
    discountReason: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    smartOriginalInvRefNo: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "date" })
    dueDate: Date;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    salesOrderNumber: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    purchaseOrderNumber: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    customerAccountNumber: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    salesPerson: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    customerContactPersonName: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    shippingVia: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    shippingReference: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    lineNumber: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    purchaseOrderLine: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    itemNumber: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    remitToAddress: string;

    @AutoMap()
    @Column({ unique: false, nullable: true, type: "varchar", length: 100 })
    billToAddress: string;

    @Column({ unique: false, nullable: true, type: "varchar", length: 50 })
    paymentId: string;

    @Column({ unique: false, type: "decimal", nullable: true })
    totalDiscountAmount: number | null;

    @OneToOne(() => InvoiceEntity, (invoice) => invoice.extraFields)
    invoice: InvoiceEntity;

}


