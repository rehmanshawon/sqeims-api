import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DepartmentController } from './controllers/department.controller';
import DepartmentEntity from './entities/department.entity';
import { DepartmentService } from './services/department.service';
import { UniqueDepartmentValidation } from './validator/uniqueDepartment.validator';
import { ResourceService } from 'src/modules/resource/services/resource.service';
import { ResourceModule } from 'src/modules/resource/resource.module';
import { SqeimsCoreModule } from '../sqeims-core/sqeims-core.module';
import { IrbmModule } from '../irbm/irbm.module';
import { RoleModule } from 'src/modules/role/role.module';

@Module({
  imports: [
    ResourceModule,
    SqeimsCoreModule,
    IrbmModule,
    RoleModule,
    TypeOrmModule.forFeature([DepartmentEntity,ResourceService])
  ],
  controllers: [DepartmentController],
  providers: [DepartmentService, UniqueDepartmentValidation],
  exports:[TypeOrmModule, DepartmentService]
})
export class DepartmentModule {}
