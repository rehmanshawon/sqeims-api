import { PartialType } from '@nestjs/mapped-types';
import { DataMappingDto } from './data-mapping.dto';

export class UpdateDataMappingDto extends PartialType(DataMappingDto) { }
