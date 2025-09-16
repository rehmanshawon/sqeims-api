import { Injectable } from "@nestjs/common";
import { InvoiceTypeRepository } from "../repositories/invoice-type.repository.service";
import InvoiceTypeEntity from "../entities/invoiceType.entity";

@Injectable()
export class InvoiceTypeService {
  constructor(private readonly invoiceTypeRepository: InvoiceTypeRepository) {}

  public async getInvoiceTypeEntity(
    inputData: string,
  ): Promise<InvoiceTypeEntity> {
    if (inputData === "Refund") {
      inputData = "Refund Note";
    }
    const allRows = await this.invoiceTypeRepository.findAll();

    const invoiceTypeEntity = allRows.find(
      (invoiceType) =>
        invoiceType.invoiceTypeCode == inputData ||
        invoiceType.invoiceTypeExample == inputData,
    );

    return invoiceTypeEntity;
  }
  async getAllInvoiceTypeEntity(): Promise<InvoiceTypeEntity[]> {
    return await this.invoiceTypeRepository.findAll();
  }
}
