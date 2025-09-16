import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import CountryEntity from "../entities/country.entity";

@Injectable()
export class CountryService {

    constructor(
        @InjectRepository(CountryEntity)
        private readonly countryRepository: Repository<CountryEntity>
    ) {
    }

    async findAll(): Promise<CountryEntity[]> {
        return await this.countryRepository.find();
    }

    async findByCode(countryCode: string): Promise<CountryEntity> {
        const country = await this.countryRepository.findOneBy({
            countryCode: countryCode?.toUpperCase()
        });
        if (!country) throw new NotFoundException("Country not found!");
        return country;
    }

    async findByName(countryName: string): Promise<CountryEntity> {
        const country = await this.countryRepository.findOneBy({
            countryName: countryName?.toUpperCase()
        });
        if (!country) throw new NotFoundException("Country not found!");
        return country;
    }

    async getcountryEntity(countryCodeText: string): Promise<CountryEntity> {
        let country: CountryEntity;
        country = await this.findByCode(countryCodeText);
        return country;
    }

    async getCountryByCodeOrName(codeOrName: string): Promise<CountryEntity | null> {
        return await this.countryRepository.findOne({
            where: [
                { countryCode: codeOrName },  // Search by country code
                { countryName: codeOrName },  // Or search by country name
            ],
        });
    }
}
