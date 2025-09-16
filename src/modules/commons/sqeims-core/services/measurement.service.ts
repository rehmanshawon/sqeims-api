import { Injectable } from "@nestjs/common";
import MeasurementEntity from "../entities/measurement.entity";
import { MeasurementRepository } from "../repositories/measurement.repository.service";

@Injectable()
export class MeasurementService {
    constructor(private readonly measurementRepository: MeasurementRepository) { }

    async getMeasurementEntity(measurementText: string): Promise<MeasurementEntity> {
        let measurement: MeasurementEntity;
            measurement = await this.getmeasurementByCode(measurementText);
        return measurement;
    }

     async getmeasurementByCode(code: string): Promise<MeasurementEntity> {
        const allRows = await this.measurementRepository.findAll();
console.log(code);
        const MeasurementEntity = allRows.find(measurement => measurement.measurementCode == code.toUpperCase());
        return MeasurementEntity;
    }

    private async getmeasurementByFullDesc(fullDesc: string): Promise<MeasurementEntity> {
        const allRows = await this.measurementRepository.findAll();

        const MeasurementEntity = allRows.find(measurement => measurement.measurementDescription.trim().toLowerCase() == fullDesc?.toLowerCase());

        return MeasurementEntity;
    }

  



}