import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_INVOICE_ACCEPTED } from "../constants/scheduler.constants";
import { AuditTrailService } from "../../audit/services/audit.service";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { LoggerService } from "src/shared/services/logger.service";
import { ValidationStatus } from "../../audit/constants/validation-status";
import { CommTypes } from "../../audit/constants/comm-types";
import { ResType } from "../../audit/constants/res-type";
import InvoiceEntity from "../entities/invoice.entity";
import { ActionType } from "../../audit/constants/action-type";
import { EInvoiceStatus } from "../constants/e-invoice-status";
// import { InvoiceTypeService } from "../../sqeims-core/services/invoice-type.service";
// import { DepartmentService } from "../../department/services/department.service";

@Processor(QUEUE_INVOICE_ACCEPTED)
export class InvoiceAcceptedProcessor {
  constructor(
    private readonly loggerService: LoggerService,

    private readonly auditTrailService: AuditTrailService,

    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,

    // private readonly invoiceTypeService: InvoiceTypeService,
    // private readonly departmentService: DepartmentService,
  ) { }

  @Process({ concurrency: 5 })
  async parse(job: Job<{
    auditTrailMaster: { eInvoiceNo: string, eInvoiceDate: Date, originaleInvoiceNo: string, department: number, invoiceType: string }, invoiceId: number
  }>) {
    try {
      const invoice = await this.invoiceRepository.findOne({
        where: { id: job.data.invoiceId },
        relations: ['department', 'invoiceType']
      });

      if (!invoice) {
        console.log("Invoice Not Found For ACCEPTED :: " + job.data.invoiceId + " :: " + job.data.auditTrailMaster.eInvoiceNo)
        // invoice.eInvoiceNo = job.data.auditTrailMaster.eInvoiceNo;
        // invoice.eInvoiceDate = job.data.auditTrailMaster.eInvoiceDate;
        // invoice.originaleInvoiceNo = job.data.auditTrailMaster.originaleInvoiceNo;
        // department = await this.departmentService.findOne(job.data.auditTrailMaster.department);
        // invoiceType = await this.invoiceTypeService.getInvoiceTypeEntity(job.data.auditTrailMaster.invoiceType);
      } else {
        const irbmResponse = {
          eInvoiceStatus: ValidationStatus.ACCEPTED,
          data: {
            validatedDateTime: invoice?.validatedDateTime,
            IrbmUIN: invoice?.IrbmUIN,
            irbmStatus: ValidationStatus.ACCEPTED,
            qrCodeLink: invoice?.qrCodeLink,
            eInvoiceStatus: ValidationStatus.ACCEPTED,
          },
        };
        const auditTrailData = await this.auditTrailService.saveAuditData(
          null,
          ValidationStatus.ACCEPTED,
          CommTypes.REQ_RES_SQEIMS_SUPPLIER,
          ResType.RESPONSE,
          JSON.stringify(irbmResponse),
          invoice,
          ActionType.MODIFY,
          null,
          invoice.department,
          invoice.invoiceType,
        );

        if (auditTrailData) {
          // Update Invoice Status
          await this.invoiceRepository.update(job.data.invoiceId, {
            eInvoiceStatus: EInvoiceStatus.ACCEPTED,
          });
          console.log("Invoice ACCEPTED For :: " + job.data.invoiceId + " :: " + job.data.auditTrailMaster.eInvoiceNo)

        } else {
          console.log("Invoice Not ACCEPTED For :: " + job.data.invoiceId + " :: " + job.data.auditTrailMaster.eInvoiceNo)
        }
      }




    } catch (error) {
      console.log('Error from Invoice ACCEPTED :: ' + job.data.invoiceId + " :: " + job.data.auditTrailMaster.eInvoiceNo);
      console.log(error);
    }
  }


}
