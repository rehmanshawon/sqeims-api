import { Module } from '@nestjs/common';
import { DataMappingController } from './controllers/data_mapping.controller';
import { DataMappingService } from './services/data_mapping.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import DataMappingTypeEntity from './entities/data-mapping-type.entity';
import DataMappingEntity from './entities/data-mapping.entity';
import { DataMappingTypeController } from './controllers/data_mapping_type.controller';
import { DataMappingTypeService } from './services/data_mapping_type.service';

@Module({
  imports: [
    TypeOrmModule.forFeature(
      [
        DataMappingTypeEntity,
        DataMappingEntity
      ])
  ],
  controllers: [
    DataMappingController,
    DataMappingTypeController
  ],
  providers: [
    DataMappingService,
    DataMappingTypeService
  ],
  exports: [
    DataMappingService,
    DataMappingTypeService
  ]
})
export class DataMappingModule { }
