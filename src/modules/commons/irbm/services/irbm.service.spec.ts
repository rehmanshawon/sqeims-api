import { Test, TestingModule } from '@nestjs/testing';
import { IrbmService } from './irbm.service';

describe('IrbmService', () => {
  let service: IrbmService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [IrbmService],
    }).compile();

    service = module.get<IrbmService>(IrbmService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
