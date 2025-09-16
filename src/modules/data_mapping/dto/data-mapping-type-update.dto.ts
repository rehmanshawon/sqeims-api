import { PartialType } from '@nestjs/mapped-types';
import { DataMappingTypeDto } from './data-mapping-type.dto';

export class UpdateDataMappingTypeDto extends PartialType(DataMappingTypeDto) { }
