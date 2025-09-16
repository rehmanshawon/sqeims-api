import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import ClassificationEntity from "../entities/classification.entity";
import { Repository } from "typeorm";
import CurrencyEntity from "../entities/currency.entity";

@Injectable()
export class CurrencyRepository {
  constructor(
    @InjectRepository(CurrencyEntity)
    private readonly repository: Repository<CurrencyEntity>,
  ) {}

  async getCurrencyByCode(currencyCode: string): Promise<CurrencyEntity> {
    return await this.repository.findOne({
      where: {
        currencyCode: currencyCode,
      },
    });
  }

  async findAll(): Promise<CurrencyEntity[]> {
    return await this.repository.find();
  }
}
