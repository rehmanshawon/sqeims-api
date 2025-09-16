import { BadRequestException, HttpStatus, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
    FilterOperator,
    PaginateQuery,
    Paginated,
    paginate,
} from "nestjs-paginate";
import { v4 as uuidv4 } from "uuid";
import DataMappingTypeEntity from '../entities/data-mapping-type.entity';
import { DataMappingTypeDto } from '../dto/data-mapping-type.dto';
import { UpdateDataMappingTypeDto } from '../dto/data-mapping-type-update.dto';

@Injectable()
export class DataMappingTypeService {

    constructor(
        @InjectRepository(DataMappingTypeEntity)
        private readonly dataMappingTypeRepository: Repository<DataMappingTypeEntity>
    ) { }

    public findAll(query: PaginateQuery): Promise<Paginated<DataMappingTypeEntity>> {
        return paginate(query, this.dataMappingTypeRepository, {
            relations: ["dataMapping"],
            sortableColumns: ["id", "tableName", "fieldToMap"],
            searchableColumns: ["tableName"],
            defaultSortBy: [["id", "DESC"]],
            filterableColumns: {
                tableName: [FilterOperator.ILIKE],
            },
        });
    }

    async findOne(id: number): Promise<DataMappingTypeEntity> {
        return await this.getDataMappingTypeInfo(id, true);
    }

    async create(
        createDataMapping: DataMappingTypeDto,
        res: any,
    ): Promise<DataMappingTypeEntity> {
        try {
            const dataMappingTypeObj = await this.dataMappingTypeRepository.save({
                ...createDataMapping,
                uuid: uuidv4(),
                status: true
            });

            return res.status(HttpStatus.OK).json({
                statusCode: HttpStatus.OK,
                data: await this.getDataMappingTypeInfo(dataMappingTypeObj.id, true),
            });

        } catch (error) {
            console.log(
                "=======Error:Failed to create data mapping===========",
                error,
            );
            throw new BadRequestException(error.response);
        }
    }

    async update(id: number, body: UpdateDataMappingTypeDto)
        : Promise<DataMappingTypeEntity> {
        try {
            const dataMappingTypeObj = await this.getDataMappingTypeInfo(id);
            if (!dataMappingTypeObj) {
                throw new NotFoundException("Data Mapping Type not found!");
            }


            await this.dataMappingTypeRepository.save({
                ...body,
                id,
            });

            return await this.getDataMappingTypeInfo(id, true)

        } catch (error) {
            console.log(
                "=======Error:Failed to update data mapping===========",
                error,
            );
            throw new BadRequestException(error.response);
        }
    }

    async getDataMappingTypeInfo(id: number, rel: boolean = false): Promise<DataMappingTypeEntity> {
        let relation = [];
        if (rel) {
            relation = ["dataMapping"];
        }

        const dataMappingTypeObj: DataMappingTypeEntity = await this.dataMappingTypeRepository.findOne({
            where: {
                id: id,
            },
            relations: relation,
        });

        if (dataMappingTypeObj) {
            return dataMappingTypeObj;
        }

        throw new NotFoundException("Data Mapping not found");
    }
}
