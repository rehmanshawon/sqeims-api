import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import CityEntity from "../entities/city.entity";

@Injectable()
export class CityService {

    constructor(
        @InjectRepository(CityEntity)
        private readonly cityRepository: Repository<CityEntity>
    ) {
    }

    // async findAll(): Promise<CityEntity[]> {
    //     return await this.cityRepository.find();
    // }

    async findByCode(cityCode: string): Promise<CityEntity> {
        const city = await this.cityRepository.findOneBy({
            cityCode: cityCode?.toUpperCase()
        });
        if (!city) {
            throw new NotFoundException("City not found!");
        }
        return city;
    }

    async findByName(cityName: string): Promise<CityEntity> {
        const city = await this.cityRepository.findOneBy({
            cityName: cityName?.toUpperCase()
        });
        if (!city) {
            throw new NotFoundException("City not found!");
        }
        return city;
    }

    async getCityByCodeOrName(codeOrName: string): Promise<CityEntity | null> {
        return await this.cityRepository.findOne({
            where: [
                { cityCode: codeOrName },  // Search by city code
                { cityName: codeOrName },  // Or search by city name
            ],
        });
    }

    async findAllByCountryAndStateCode(countryId?: string, stateCode?: string): Promise<CityEntity[]> {
        const city = this.cityRepository.find({
            where:
                { countryCode: countryId, stateCode: stateCode }
        })
        //     .createQueryBuilder("city")
        //     .leftJoinAndSelect('city.country', 'country')
        //     .where("country.id = :countryId", { countryId: countryId });

        // const finalData = await city.getMany();

        return city;
    }
}
