import { Test, TestingModule } from '@nestjs/testing';
import { BusinessAppsService } from './businessApps.service';

describe('BusinessAppsService', () => {
  let service: BusinessAppsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [BusinessAppsService],
    }).compile();

    service = module.get<BusinessAppsService>(BusinessAppsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
