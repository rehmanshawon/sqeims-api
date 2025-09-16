import { Injectable } from "@nestjs/common";
import CurrencyEntity from "../entities/currency.entity";
import { CurrencyRepository } from "../repositories/currency.repository.service";

@Injectable()
export class CurrencyService {
  constructor(private readonly currencyRepository: CurrencyRepository) {}

  async findAll(): Promise<CurrencyEntity[]> {
    return await this.currencyRepository.findAll();
  }

  async findByCode(currencyCode: string): Promise<CurrencyEntity> {
    const currency = await this.currencyRepository.getCurrencyByCode(
      currencyCode?.toUpperCase(),
    );
    
    return currency;
  }
}
