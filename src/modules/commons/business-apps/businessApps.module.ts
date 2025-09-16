import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessAppEntity } from './entities/businessApp.entity';
import { BusinessAppsController } from './businessApps.controller';
import { BusinessAppsService } from './businessApps.service';
import { AuthModule } from 'src/modules/auth/auth.module';
import { LoginBusinessAppDto } from './dto/login-business-app.dto';

@Module({
  imports: [
    forwardRef(() => AuthModule),
    TypeOrmModule.forFeature([BusinessAppEntity]),
  ],
  controllers: [BusinessAppsController],
  providers: [BusinessAppsService, LoginBusinessAppDto],
  exports: [BusinessAppsService, LoginBusinessAppDto],
})
export class BusinessAppsModule { }
