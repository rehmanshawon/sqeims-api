import { Test, TestingModule } from '@nestjs/testing';
import { TaxSummaryController } from './tax-summary.controller';

describe('TaxSummaryController', () => {
  let controller: TaxSummaryController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [TaxSummaryController],
    }).compile();

    controller = module.get<TaxSummaryController>(TaxSummaryController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
