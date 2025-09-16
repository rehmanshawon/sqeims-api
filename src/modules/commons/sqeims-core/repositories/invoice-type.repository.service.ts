import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import InvoiceTypeEntity from "../entities/invoiceType.entity";

@Injectable()
export class InvoiceTypeRepository {

    constructor(@InjectRepository(InvoiceTypeEntity)
    private readonly repository: Repository<InvoiceTypeEntity>) { }

    private cachedData: InvoiceTypeEntity[] = null;

    public async findAll(): Promise<InvoiceTypeEntity[]> {
        if (!this.cachedData || this.cachedData.length == 0) {
            this.cachedData = await this.repository.find();
        }

        return this.cachedData;
    }

    public clearData() {
        this.cachedData = null;
    }
}