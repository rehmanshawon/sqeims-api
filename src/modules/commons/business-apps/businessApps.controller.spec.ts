import { Test, TestingModule } from '@nestjs/testing';
import {  BusinessAppsController } from './businessApps.controller';
import { BusinessAppsService } from './businessApps.service';

describe('AppsController', () => {
  let controller: BusinessAppsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [BusinessAppsController],
      providers: [BusinessAppsService],
    }).compile();

    controller = module.get<BusinessAppsController>(BusinessAppsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
