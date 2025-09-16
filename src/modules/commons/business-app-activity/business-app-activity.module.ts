import { Module } from '@nestjs/common';
import { BusinessAppActivityService } from './business-app-activity.service';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessAppActivityEntity } from './entities/business-app-activity.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BusinessAppActivityEntity])],
  providers: [BusinessAppActivityService],
  exports: [BusinessAppActivityService],
})
export class BusinessAppActivityModule {}
