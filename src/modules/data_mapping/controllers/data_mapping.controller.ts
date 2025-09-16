import { Body, Controller, Get, Param, ParseIntPipe, Post, Put, Query, Res, UseGuards } from '@nestjs/common';
import { DataMappingService } from '../services/data_mapping.service';
import { AppAuthGuard } from 'src/modules/auth/guards/app-auth.guard';
import { ApiTags } from "../../../common/constants/api-tags";
import { ApiOperation, ApiBearerAuth, ApiQuery } from "@nestjs/swagger";
import { Paginate, PaginateQuery, Paginated } from 'nestjs-paginate';
import DataMappingEntity from '../entities/data-mapping.entity';
import { DataMappingDto } from '../dto/data-mapping.dto';
import { UpdateDataMappingDto } from '../dto/data-mapping-update.dto';

@Controller('data-mapping')
@ApiBearerAuth()
@UseGuards(AppAuthGuard)
export class DataMappingController {
  constructor(private readonly dataMappingService: DataMappingService) { }

  @Get()
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "find all data mapping" })
  public findAll(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<DataMappingEntity>> {
    query.limit = query.limit && query.limit <= 500 ? query.limit : 500;
    return this.dataMappingService.findAll(query);
  }

  @Get(":id")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "get one data mapping by id" })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<DataMappingEntity> {
    return this.dataMappingService.findOne(id);
  }

  @Post()
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "create new data mapping" })
  create(
    @Body() createDataMappingDto: DataMappingDto,
    @Res() res: any,
  ): Promise<DataMappingEntity> {
    return this.dataMappingService.create(createDataMappingDto, res);
  }

  @Put(":id")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "update data mapping" })
  async update(
    @Param("id") id: string,
    @Body() body: UpdateDataMappingDto
  ) {
    return this.dataMappingService.update(parseInt(id), body);
  }

  @Get("/get-irbm-code/:company_code/:client_code")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "get IRBM Code" })
  findIRBMCode(
    @Param('company_code') companyCode: string,
    @Param('client_code') clientCode: string,
  ) {
    return this.dataMappingService.findIRBMCode(clientCode,null,companyCode);
  }

  @Get("/get-client-code/:company_code/:irbm_code/:table_name?")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "get Client Code" })
  @ApiQuery({ name: 'company_code', required: false, type: String })
  @ApiQuery({ name: 'irbm_code', required: true, type: String })
  @ApiQuery({ name: 'table_name', required: false, type: String })
  findClientCode(
    @Query ('irbm_code') IRBMCode: string,
    @Query('table_name') tableName?: string,
    @Query('company_code') companyCode?: string,

  ) {
    return this.dataMappingService.findClientCode(IRBMCode, tableName, companyCode);
  }

  @Get("/bulk-upload/country")
  @ApiOperation({ tags: [ApiTags.DATA_MAPPING], summary: "Bulk upload data from json" })
  bulkUpload() {
    return this.dataMappingService.bulkUpload();
  }

}
