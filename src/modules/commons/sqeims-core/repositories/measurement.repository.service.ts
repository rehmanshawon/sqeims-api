import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import MeasurementEntity from "../entities/measurement.entity";
import { Repository } from "typeorm";

@Injectable()
export class MeasurementRepository {

    constructor(@InjectRepository(MeasurementEntity)
    private readonly repository: Repository<MeasurementEntity>) { }

    private cachedData: MeasurementEntity[] = null;

    public async findAll(): Promise<MeasurementEntity[]> {
        if (!this.cachedData || this.cachedData.length == 0) {
            this.cachedData = await this.repository.find();
        }

        return this.cachedData;
    }

    public clearData() {
        this.cachedData = null;
    }
}