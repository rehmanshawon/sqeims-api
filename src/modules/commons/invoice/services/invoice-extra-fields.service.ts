import { BadRequestException, Injectable } from "@nestjs/common";
import { DataSource, EntityManager, Repository } from "typeorm";
import { InvoiceExtraFieldsDto } from "../dto/invoice-extra-fields.dto";
import { InjectRepository } from "@nestjs/typeorm";
import InvoiceExtraFiledsEntity from "../entities/invoice-extra-field.entity";

@Injectable()
export class ExtraFieldsService {
  constructor(
    @InjectRepository(InvoiceExtraFiledsEntity)
    private readonly invoiceExtraFieldsRepository: Repository<InvoiceExtraFiledsEntity>,
  ) { }

  async getkExtraFieldsFromExtraFieldDto(
    manager: EntityManager,
    ExtraFieldsdto: InvoiceExtraFieldsDto,
  ) {
    const newShippingObj: any = manager.create(InvoiceExtraFiledsEntity, {
      ...new InvoiceExtraFiledsEntity(),
      discountReason: ExtraFieldsdto.discountReason,
      smartOriginalInvRefNo: ExtraFieldsdto.smartOriginalInvRefNo,
      dueDate: ExtraFieldsdto.dueDate,
      salesOrderNumber: ExtraFieldsdto.salesOrderNumber,
      purchaseOrderNumber: ExtraFieldsdto.purchaseOrderNumber,
      customerAccountNumber: ExtraFieldsdto.customerAccountNumber,
      salesPerson: ExtraFieldsdto.salesPerson,
      customerContactPersonName: ExtraFieldsdto.customerContactPersonName,
      shippingVia: ExtraFieldsdto.shippingVia,
      shippingReference: ExtraFieldsdto.shippingReference,
      lineNumber: ExtraFieldsdto.lineNumber,
      purchaseOrderLine: ExtraFieldsdto.purchaseOrderLine,
      itemNumber: ExtraFieldsdto.itemNumber,
      remitToAddress: ExtraFieldsdto.remitToAddress,
      billToAddress: ExtraFieldsdto.billToAddress,
      paymentId: ExtraFieldsdto.paymentId,
      totalDiscountAmount: ExtraFieldsdto.totalDiscountAmount
    });

    return await manager.save(newShippingObj);
  }

}