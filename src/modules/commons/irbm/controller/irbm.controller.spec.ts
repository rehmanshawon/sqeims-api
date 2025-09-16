import { Test, TestingModule } from '@nestjs/testing';
import { IrbmController } from './irbm.controller';

describe('ControllerController', () => {
  let controller: IrbmController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [IrbmController],
    }).compile();

    controller = module.get<IrbmController>(IrbmController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
