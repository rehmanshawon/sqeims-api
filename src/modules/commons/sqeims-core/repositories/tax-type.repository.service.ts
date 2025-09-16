import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import TaxTypeEntity from "../entities/taxType.entity";

@Injectable()
export class TaxTypeRepository {

    constructor(@InjectRepository(TaxTypeEntity)
    private readonly repository: Repository<TaxTypeEntity>) { }

    private cachedData: TaxTypeEntity[] = null;

    public async findAll(): Promise<TaxTypeEntity[]> {
        if (!this.cachedData || this.cachedData.length == 0) {
            this.cachedData = await this.repository.find();
        }

        return this.cachedData;
    }

    public clearData() {
        this.cachedData = null;
    }
}