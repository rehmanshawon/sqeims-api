import { INestApplication } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken, TypeOrmModule } from "@nestjs/typeorm";
import { AppModule } from "src/app.module";
import { dataSourceOptions } from "src/db/data-source";
import { Repository } from "typeorm";
import UserEntity from "../../modules/users/entities/user.entity";
import { UserService } from "../../modules/users/services/user.service";
import { InvoiceService } from "../../modules/commons/invoice/services/invoice.service";

export const setUpApp = async () => {
  let app: INestApplication;
  let userRepository: Repository<UserEntity>;
  let userService: UserService;
  let invoiceService: InvoiceService;
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [
      TypeOrmModule.forRoot({ ...dataSourceOptions, entities: ['src/modules/**/entities/*.entity{.ts,.js}'], }),
      AppModule
    ],
  }).compile();

  app = moduleFixture.createNestApplication();
  userRepository = moduleFixture.get<Repository<UserEntity>>(getRepositoryToken(UserEntity));
  userService = moduleFixture.get<UserService>(UserService);
  invoiceService = moduleFixture.get<InvoiceService>(InvoiceService);
  return {
    app,
    invoiceService,
    userRepository,
    userService
  };
}