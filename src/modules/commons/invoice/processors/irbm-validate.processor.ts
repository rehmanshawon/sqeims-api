import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_IRBM_VALIDATE } from "../constants/scheduler.constants";
import { InvoiceService } from "../services/invoice.service";
import { AuditTrailService } from "../../audit/services/audit.service";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { InvoiceProcessor } from "./invoice.processor";
import InvoiceEntity from "../entities/invoice.entity";
import AuditTrailMasterEntity from "../../audit/entities/auditMaster.entity";
import { ValidationStatus } from "../../audit/constants/validation-status";
import { CommTypes } from "../../audit/constants/comm-types";
import { ActionType } from "../../audit/constants/action-type";
import { ResType } from "../../audit/constants/res-type";
import { EInvoiceStatus } from "../constants/e-invoice-status";

@Processor(QUEUE_IRBM_VALIDATE)
export class IRBMValidateProcessor {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly invoiceProcessor: InvoiceProcessor,
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
    private readonly auditTrailService: AuditTrailService,
  ) { }

  @Process({ concurrency: 5 })
  async parse(job: Job<{ eInvoiceNo: string, id: number }>) {
    try {
      const invoiceId = job.data.id
      const invoice = await this.invoiceRepository.findOne({
        where: { id: invoiceId },
        relations: ['department', 'invoiceType']
      })
      const auditTrailMaster = await this.auditTrailMasterRepository.findOne({
        where: { invoice: { id: invoiceId } },
        relations: ['invoice', 'lastAuditTrailDetail']
      })
      const result: any = await this.invoiceProcessor.getInvoiceFromIrbm(invoice);
      // console.log("result")
      // console.log(result)
      if (result?.status === 'Invalid') {
       
        const InvalidValidationError = result.validationResults.validationSteps.filter(res => res.status == "Invalid")
        const validationErrorMessage = []
        InvalidValidationError[0].error.innerError.map((res: { error: any; }) => validationErrorMessage.push(res.error))

        const validationError = [{ "property": "400:BadStructure", "errors": validationErrorMessage }]
        await this.auditTrailService.saveRejectResponseLogInAuditTable(invoice, ValidationStatus.INVALID, result, validationError, invoice.department, auditTrailMaster)
        auditTrailMaster.invoice.eInvoiceStatus = EInvoiceStatus.INVALID;
        auditTrailMaster.invoice.IrbmLongID = result?.longId
        auditTrailMaster.invoice.irbmStatus =  ValidationStatus.INVALID ;
        await this.invoiceRepository.save(auditTrailMaster.invoice)
        await this.invoiceRepository.update(auditTrailMaster?.invoice?.id,
          { eInvoiceStatus: EInvoiceStatus.INVALID });

      }
      if (result?.status === 'Valid') {
        await this.auditTrailService.saveAuditData(
          null,
          ValidationStatus.VALIDATED,
          CommTypes.REQ_RES_IRBM_SQIMS,
          ResType.RESPONSE,
          JSON.stringify(result),
          invoice,
          ActionType.MODIFY,
          auditTrailMaster,
          invoice.department,
          invoice.invoiceType
        );
        auditTrailMaster.invoice.eInvoiceStatus = EInvoiceStatus.VALIDATED;
        auditTrailMaster.invoice.IrbmLongID = result?.longId;
        auditTrailMaster.invoice.validatedDateTime = result?.dateTimeValidated;
        auditTrailMaster.invoice.irbmStatus =  ValidationStatus.VALIDATED;
        await this.invoiceRepository.save(auditTrailMaster.invoice)
        await this.invoiceRepository.update(auditTrailMaster?.invoice?.id,
          { eInvoiceStatus: EInvoiceStatus.VALIDATED });

      }
      console.log('Retrieved the result from IRBM :: ', invoice.id, invoice.IrbmUIN, result?.status);

    } catch (error) {
      console.error('IRBM Validation Response message :: ', error?.message);
      console.error('IRBM Validation Response Error :: ', error?.response?.data);
      console.error('IRBM Validation Response Error details :: ', error?.response?.data?.error?.details);
    }
  }


}
