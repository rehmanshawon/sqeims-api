import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { IrbmController } from './controller/irbm.controller';
import { IrbmService } from './services/irbm.service';
import { InvoiceTransformer } from './services/json.transformer';
import { IrbmTokenManagementService } from './services/irbm-token-management.service';
import { IrbmUtility } from './utility/irbm.utility';
import InvoiceEntity from '../invoice/entities/invoice.entity';
import { SharedModule } from '../shared/shared.module';


@Module({
  imports: [
    forwardRef(() => SharedModule),  
    TypeOrmModule.forFeature([ InvoiceEntity]),
  ],
  controllers: [IrbmController],
  providers: [
    IrbmService,
    InvoiceTransformer,
    IrbmTokenManagementService,
    IrbmUtility,
  ],
  exports: [IrbmService, IrbmTokenManagementService, InvoiceTransformer, IrbmUtility]
})
export class IrbmModule {}
