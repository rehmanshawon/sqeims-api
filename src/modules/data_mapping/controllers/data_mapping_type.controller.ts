import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Res, UseGuards } from '@nestjs/common';
import { AppAuthGuard } from 'src/modules/auth/guards/app-auth.guard';
import { ApiTags } from "../../../common/constants/api-tags";
import { ApiOperation, ApiBearerAuth } from "@nestjs/swagger";
import { Paginate, PaginateQuery, Paginated } from 'nestjs-paginate';
import { DataMappingTypeService } from '../services/data_mapping_type.service';
import { DataMappingTypeDto } from '../dto/data-mapping-type.dto';
import { UpdateDataMappingTypeDto } from '../dto/data-mapping-type-update.dto';
import DataMappingTypeEntity from '../entities/data-mapping-type.entity';

@Controller('data-mapping-type')
@ApiBearerAuth()
@UseGuards(AppAuthGuard)
export class DataMappingTypeController {
  constructor(private readonly dataMappingTypeService: DataMappingTypeService) { }

  @Get()
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING_TYPE], summary: "find all data mapping type" })
  public findAll(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<DataMappingTypeEntity>> {
    query.limit = query.limit && query.limit <= 500 ? query.limit : 500;
    return this.dataMappingTypeService.findAll(query);
  }

  @Get(":id")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING_TYPE], summary: "get one data mapping type by id" })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<DataMappingTypeEntity> {
    return this.dataMappingTypeService.findOne(id);
  }

  @Post()
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING_TYPE], summary: "create new data mapping type" })
  create(
    @Body() createDataMappingTypeDto: DataMappingTypeDto,
    @Res() res: any,
  ): Promise<DataMappingTypeEntity> {
    return this.dataMappingTypeService.create(createDataMappingTypeDto, res);
  }

  @Put(":id")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING_TYPE], summary: "update data mapping type" })
  async update(
    @Param("id") id: string,
    @Body() body: UpdateDataMappingTypeDto
  ) {
    return this.dataMappingTypeService.update(parseInt(id), body);
  }

}
