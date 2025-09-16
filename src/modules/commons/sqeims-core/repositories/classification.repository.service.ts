import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import ClassificationEntity from "../entities/classification.entity";
import { Repository } from "typeorm";

@Injectable()
export class ClassificationRepository {

    constructor(@InjectRepository(ClassificationEntity)
    private readonly repository: Repository<ClassificationEntity>) { }

    private cachedData: ClassificationEntity[] = null;

    public async findAll(): Promise<ClassificationEntity[]> {
        if (!this.cachedData || this.cachedData.length == 0) {
            this.cachedData = await this.repository.find();
        }

        return this.cachedData;
    }

    public clearData() {
        this.cachedData = null;
    }
}