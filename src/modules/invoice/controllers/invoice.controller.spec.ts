import { Test, TestingModule } from "@nestjs/testing";
import {InvoiceController} from "./invoice.controller";
import {InvoiceService} from "../services/invoice.service";

describe("invoiceController", () => {
  let invoiceController: InvoiceController;
  let invoiceService: InvoiceService;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [InvoiceController],
      providers: [
        InvoiceService,
      ],
    }).compile();

    invoiceController = app.get<InvoiceController>(InvoiceController);
  });

  it("should be defined", () => {
  });

  describe("create()", () => {

  });

  describe("findAll()", () => {

  });

  describe("remove()", () => {
    // it('should remove the user', () => {
    //   usersController.remove('2');
    //   expect(usersService.remove).toHaveBeenCalled();
    // });
  });
});
