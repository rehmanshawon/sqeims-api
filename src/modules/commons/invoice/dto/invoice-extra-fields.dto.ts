import {IsOptional} from "class-validator";
import { ApiProperty } from "@nestjs/swagger";

export class InvoiceExtraFieldsDto {
    @ApiProperty()
    @IsOptional()
    discountReason: string;

    @ApiProperty()
    @IsOptional()
    smartOriginalInvRefNo: string;

    @ApiProperty()
    @IsOptional()
    dueDate: Date;

    @ApiProperty()
    @IsOptional()
    salesOrderNumber: string;

    @ApiProperty()
    @IsOptional()
    purchaseOrderNumber: string;

    @ApiProperty()
    @IsOptional()
    customerAccountNumber: string;

    @ApiProperty()
    @IsOptional()
    salesPerson: string;

    @ApiProperty()
    @IsOptional()
    customerContactPersonName: string;

    @ApiProperty()
    @IsOptional()
    shippingVia: string;

    @ApiProperty()
    @IsOptional()
    shippingReference: string;

    @ApiProperty()
    @IsOptional()
    lineNumber: string;

    @ApiProperty()
    @IsOptional()
    purchaseOrderLine: string;

    @ApiProperty()
    @IsOptional()
    itemNumber: string;

    @ApiProperty()
    @IsOptional()
    remitToAddress: string;

    @ApiProperty()
    @IsOptional()
    billToAddress: string;

    @ApiProperty()
    @IsOptional()
    paymentId: string;

    @ApiProperty()
    @IsOptional()
    totalDiscountAmount: number | null;

    [key: string]: any;
}