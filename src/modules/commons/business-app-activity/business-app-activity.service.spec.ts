import { Test, TestingModule } from '@nestjs/testing';
import { BusinessAppActivityService } from './business-app-activity.service';

describe('BusinessAppActivityService', () => {
  let service: BusinessAppActivityService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BusinessAppActivityService],
    }).compile();

    service = module.get<BusinessAppActivityService>(BusinessAppActivityService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
