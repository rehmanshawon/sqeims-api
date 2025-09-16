import { Module } from '@nestjs/common';
import { TaxSummaryController } from './controllers/tax-summary.controller';
import InvoiceEntity from '../invoice/entities/invoice.entity';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaxSummaryService } from './services/tax-summary.service';
import InvoiceDetailsEntity from '../invoice/entities/invoice-details.entity';
import TaxTypeEntity from '../sqeims-core/entities/taxType.entity';

@Module({
  imports: [TypeOrmModule.forFeature([InvoiceEntity,InvoiceDetailsEntity,TaxTypeEntity])],
  controllers: [TaxSummaryController],
  providers: [TaxSummaryService,InvoiceDetailsEntity]
})
export class TaxSummaryModule {}
