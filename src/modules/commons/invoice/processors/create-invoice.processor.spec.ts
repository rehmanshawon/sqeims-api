import 'reflect-metadata';
import { Test, TestingModule } from "@nestjs/testing";
import { CreateInvoiceProcessor } from "./create-invoice.processor";
import { InvoiceService } from "../services/invoice.service";
import { DataMappingService } from "src/modules/data_mapping/services/data_mapping.service";
import { AuditTrailService } from "../../audit/services/audit.service";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { Source } from "../entities/enum/source.enum";
import { Job } from "bull";
import { invoicePayload } from 'src/modules/invoice/e2e/invoice.e2e-payload';
import { setUpApp } from 'test/utilities/setup-app';
import { DuplicationValidation } from '../validator/duplication.validator';


// jest.mock("class-validator", () => ({
//     ...jest.requireActual("class-validator"),
//     validate: jest.fn().mockResolvedValue([]),
// }));

describe("CreateInvoiceProcessor", () => {
    let processor: CreateInvoiceProcessor;
    let invoiceService: jest.Mocked<InvoiceService>;
    let dataMappingService: jest.Mocked<DataMappingService>;
    let auditService: jest.Mocked<AuditTrailService>;
    let duplicationValidation: DuplicationValidation;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CreateInvoiceProcessor,
                {
                    provide: InvoiceService,
                    useValue: {
                        createInvoiceAndValidateWithIrbm: jest.fn(),
                    },
                },
                {
                    provide: DataMappingService,
                    useValue: {
                        dataManipulation: jest.fn(),
                        dataMappingObjects: jest.fn(),
                        customChecking: jest.fn(),
                    },
                },
                {
                    provide: AuditTrailService,
                    useValue: {
                        handleValidationExceptions: jest.fn(),
                        saveFailedResponseLogInAuditTable: jest.fn(),
                    },
                },
                // DuplicationValidation,
                // {
                //   provide: InvoiceService,
                //   useValue: { getExistingInvoiceInSameYear: jest.fn() },
                // },
            ],
        }).compile();

        processor = module.get<CreateInvoiceProcessor>(CreateInvoiceProcessor);
        invoiceService = module.get(InvoiceService);
        dataMappingService = module.get(DataMappingService);
        auditService = module.get(AuditTrailService);
        // duplicationValidation  = module.get(DuplicationValidation);
    });

    it('should be defined', () => {
        expect(processor).toBeDefined();
    });

    it('should successfully process and create an invoice', async () => {
        const jobData = {
            dto: invoicePayload.originalPayload,
            originalInvoiceId: 946,
            source: Source.API,
        };
        const job = { data: jobData } as Job;

        dataMappingService.dataManipulation.mockResolvedValue(jobData.dto);
        dataMappingService.dataMappingObjects.mockResolvedValue(jobData.dto);
        dataMappingService.customChecking.mockResolvedValue(jobData.dto);
        invoiceService.createInvoiceAndValidateWithIrbm.mockResolvedValue({
            statusCode: 200,
            data: {
                UUID: "3137ae58-ea76-434b-97b9-f0f15785cc7c",
                irbmStatus: "Submitted",
                eInvoiceNumber: "INV3847779",
                eInvoiceDate: "2024-07-15",
                eInvoiceTime: "01:00:00Z",
                qrCodeLink: "string",
            },
            message: "The invoice verification has been passed and in the queue to get validity from IRBM",
        });

        const result = await processor.parse(job);

        expect(dataMappingService.dataManipulation).toHaveBeenCalledWith(jobData.dto);
        expect(dataMappingService.dataMappingObjects).toHaveBeenCalled();
        expect(dataMappingService.customChecking).toHaveBeenCalled();
        expect(invoiceService.createInvoiceAndValidateWithIrbm).toHaveBeenCalled();
        expect(result).toBeUndefined();
    });

});
