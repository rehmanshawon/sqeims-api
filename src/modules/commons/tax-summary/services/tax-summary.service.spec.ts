import { Test, TestingModule } from '@nestjs/testing';
import { TaxSummaryService } from './tax-summary.service';

describe('TaxSummaryService', () => {
  let service: TaxSummaryService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TaxSummaryService],
    }).compile();

    service = module.get<TaxSummaryService>(TaxSummaryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
