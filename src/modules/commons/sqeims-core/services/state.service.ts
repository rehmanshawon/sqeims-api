import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import StateEntity from "../entities/state.entity";

@Injectable()
export class StateService {

    constructor(
        @InjectRepository(StateEntity)
        private readonly stateRepository: Repository<StateEntity>
    ) {
    }

    // async findAll(): Promise<StateEntity[]> {
    //     return await this.stateRepository.find();
    // }

    async findByCode(stateCode: string): Promise<StateEntity> {
        const state = await this.stateRepository.findOneBy({
            stateCode: stateCode?.toUpperCase()
        });
        if (!state) {
            throw new NotFoundException("State not found!");
        }
        return state;
    }

    async findByName(stateName: string): Promise<StateEntity> {
        const state = await this.stateRepository.findOneBy({
            stateName: stateName?.toUpperCase()
        });
        if (!state) {
            throw new NotFoundException("State not found!");
        }
        return state;
    }

    async getStateByCodeOrName(codeOrName: string): Promise<StateEntity | null> {
        return await this.stateRepository.findOne({
            where: [
                { stateCode: codeOrName },  // Search by state code
                { stateName: codeOrName },  // Or search by state name
            ],
        });
    }

    async findAllByCountryCode(countryId: string): Promise<StateEntity[]> {
        const state = this.stateRepository.findBy({ countryCode: countryId })

        return state;
    }
}
