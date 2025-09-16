import { HttpStatus, Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import dayjs from "dayjs";
import { InvoiceTypeService } from "src/modules/commons/sqeims-core/services/invoice-type.service";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import { ValidationStatus } from "src/modules/commons/audit/constants/validation-status";
import { EInvoiceStatus } from "src/modules/commons/invoice/constants/e-invoice-status";
import { CommTypes } from "src/modules/commons/audit/constants/comm-types";
import { ResType } from "src/modules/commons/audit/constants/res-type";
import { LockService } from "../schedulers/lock.service";
import { LOCK_RESOURCE } from "../constants/lock.constants";
import { Queue } from "bull";
import { InjectQueue } from "@nestjs/bull";
import { QUEUE_INVOICE_ACCEPTED, QUEUE_IRBM_VALIDATE } from "../constants/scheduler.constants";

@Injectable()
export class AcceptedInvoiceService {
  tracker = {};
  constructor(
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,

    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>,

    private readonly auditTrailService: AuditTrailService,
    private readonly invoiceTypeService: InvoiceTypeService,
    private readonly lockService: LockService,
    @InjectQueue(QUEUE_INVOICE_ACCEPTED) private queue: Queue,
  ) { }

  async invoiceAcceptance(schedulerId: string): Promise<any> {
    if (await this.lockService.acquireLock(LOCK_RESOURCE.ACCEPTANCE, schedulerId)) {
      const auditTrailMasters = await this.auditTrailMasterRepository
        .createQueryBuilder("auditTrailMaster")
        .select("auditTrailDetails.actionTime", "auditTrailDetails_actionTime")
        .addSelect("auditTrailDetails.actionType", "auditTrailDetails_actionType")
        .addSelect("auditTrailDetails.invoiceType", "auditTrailDetails_invoiceType")
        .addSelect("auditTrailMaster.invoiceId", "invoiceId")
        .addSelect("auditTrailMaster.departmentId", "departmentId")
        .addSelect("auditTrailDetails.validationStatus", "auditTrailDetails_validationStatus")
        .leftJoin("auditTrailMaster.lastAuditTrailDetail", "auditTrailDetails")
        .leftJoin("auditTrailDetails.invoiceType", "invoiceType")
        .leftJoin("auditTrailMaster.department", "dept")
        .where("auditTrailDetails.validationStatus = :status", {
          status: ValidationStatus.VALIDATED,
        })
        .getRawMany();
      let length = auditTrailMasters.length;
      if (length === 0) {
        await this.lockService.releaseLock(LOCK_RESOURCE.ACCEPTANCE, schedulerId);
      }
      auditTrailMasters.forEach(async (auditTrailMaster: any) => {
        if (this.tracker[auditTrailMaster.invoiceId]) {
          return;
        } else {
          this.tracker[auditTrailMaster.invoiceId] = true;
        }
        setImmediate(async () => {
          try {
            const accptedDate = dayjs(auditTrailMaster.auditTrailDetails_actionTime)
              .add(72, "hours")
              .toISOString();
            const currentDate = dayjs(new Date()).toISOString();
            if (currentDate >= accptedDate) {
              const eInvoiceId = auditTrailMaster.invoiceId;
              const existingJob = await this.queue.getJob(eInvoiceId);
              if (!existingJob) {
                const payload = {
                  eInvoiceNo: auditTrailMaster.eInvoiceNo,
                  eInvoiceDate: auditTrailMaster.eInvoiceDate,
                  originaleInvoiceNo: auditTrailMaster.originaleInvoiceNo,
                  department: auditTrailMaster.departmentId,
                  invoiceType: auditTrailMaster.invoiceId,
                }
                // Add the job to the queue with the specified ID
                await this.queue.add(
                  { auditTrailMaster: payload, invoiceId: eInvoiceId },
                  { jobId: eInvoiceId, removeOnComplete: true, removeOnFail: true, delay: 4500, attempts: 1, timeout: 9000 });

                console.log(`[${LOCK_RESOURCE.ACCEPTANCE}] | Job added with ID: ${eInvoiceId}`);
              } else {
                console.log(`[${LOCK_RESOURCE.ACCEPTANCE}] | Job with ID ${eInvoiceId} already exists.`);
              }
            }

            // if (currentDate >= accptedDate && auditTrailMaster.auditTrailDetails_validationStatus == ValidationStatus.VALIDATED) {
            //   const irbmResponse = {
            //     eInvoiceStatus: ValidationStatus.ACCEPTED,
            //     data: {
            //       validatedDateTime: "",
            //       IrbmUIN: "",
            //       irbmStatus: ValidationStatus.ACCEPTED,
            //       qrCodeLink: "",
            //       eInvoiceStatus: ValidationStatus.ACCEPTED,
            //     },
            //   };
            //   const irbmData = await this.auditTrailService.saveAuditData(
            //     null,
            //     ValidationStatus.ACCEPTED,
            //     CommTypes.REQ_RES_SQEIMS_SUPPLIER,
            //     ResType.RESPONSE,
            //     JSON.stringify(irbmResponse),
            //     invoice,
            //     auditTrailMaster.auditTrailDetails_actionType,
            //     null,
            //     auditTrailMaster.auditTrailMaster_departmentId,
            //     invoiceType,
            //   );

            //   if (irbmData) {
            //     // Update Invoice Status
            //     await this.invoiceRepository.update(auditTrailMaster.invoiceId, {
            //       eInvoiceStatus: EInvoiceStatus.ACCEPTED,
            //     });
            //     // Audit trail > validated final
            //     const responseToSend = {
            //       invoiceNo: auditTrailMaster.auditTrailDetails_eInvoiceNo,
            //       irbmStatus: auditTrailMaster.auditTrailDetails_irbmStatus,
            //       IrbmUIN: auditTrailMaster.auditTrailDetails_IrbmUIN,
            //       eInvoiceDate: auditTrailMaster.auditTrailDetails_validatedDateTime,
            //       qrCodeLink:
            //         "http://sqeims-irbm-admin.skill-quotient.com/" +
            //         auditTrailMaster.auditTrailDetails_IrbmUIN,
            //     };

            //     const finalSuccessResponse = {
            //       statusCode: HttpStatus.OK,
            //       data: responseToSend,
            //       message: "Successfully accepted invoice.",
            //     };
            //     return finalSuccessResponse;
            //   } else {
            //     const finalFailedResponse = {
            //       statusCode: HttpStatus.BAD_REQUEST,
            //       data: null,
            //       message: "Failed to accept eInvoice.",
            //     };
            //     return finalFailedResponse;
            //   }
            // }
          } catch (error) {
            console.log(`[${LOCK_RESOURCE.ACCEPTANCE}] Error from IRBM retry:: `, error);
          } finally {
            delete this.tracker[auditTrailMaster.id];
            length--;
            if (length === 0) {
              await this.lockService.releaseLock(LOCK_RESOURCE.ACCEPTANCE, schedulerId);
            }
          }
        })
      });
    }
  }
}
