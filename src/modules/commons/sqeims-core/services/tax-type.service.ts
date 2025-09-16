import { Injectable } from "@nestjs/common";
import TaxTypeEntity from "../entities/taxType.entity";
import { TaxTypeRepository } from "../repositories/tax-type.repository.service";

@Injectable()
export class TaxTypeService {
    constructor(private readonly taxTypeRepository: TaxTypeRepository) { }

    async getTaxTypeEntity(inputData: string): Promise<TaxTypeEntity> {
        const allRows = await this.taxTypeRepository.findAll();

        const taxTypeEntity = allRows.find(taxType => taxType.taxTypeCode == inputData || taxType.taxTypeDescription == inputData);

        return taxTypeEntity;
    }
    async getTaxTypeDescriptionMap(): Promise<{[key:string]:string}> {
        const taxTypes = await this.taxTypeRepository.findAll();
        const taxTypeDescriptionMap={}
        taxTypes.forEach(taxType => {
            taxTypeDescriptionMap[taxType.taxTypeCode] = taxType.taxTypeDescription;
        });
        return taxTypeDescriptionMap;
    }

    async findAll(): Promise<TaxTypeEntity[]> {
        return await this.taxTypeRepository.findAll();
    }
}
