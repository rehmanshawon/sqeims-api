// import { Process, Processor } from "@nestjs/bull";
// import { Job } from "bull";
// import { QUEUE_CREATE_INVOICE } from "../constants/scheduler.constants";
// import { InvoiceService } from "../services/invoice.service";
// import { CreateInvoiceDto } from "../dto/invoice.dto";

// @Processor(QUEUE_CREATE_INVOICE)
// export class CreateInvoiceProcessor {
//   constructor(
//     private readonly invoiceService: InvoiceService,
//   ) {}

//     @Process()
//     async parse(job: Job<{ dto: CreateInvoiceDto }>) {
//       try {
//         return await this.invoiceService.createInvoiceAndValidateWithIrbm(job?.data?.dto);
//       } catch(e){
//         console.error(e);
//       }
//     }
// }


import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_INVOICE_CREATE } from "../constants/scheduler.constants";
import { InvoiceService } from "../services/invoice.service";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { DataMappingService } from "src/modules/data_mapping/services/data_mapping.service";
import { AuditTrailService } from "../../audit/services/audit.service";
import { Source } from "../entities/enum/source.enum";
import { HttpException, HttpStatus, NotFoundException } from "@nestjs/common";
import { plainToClass } from "class-transformer";
import { validate, ValidationError } from "class-validator";
import { ValidationException } from "src/common/exceptions/validation.exception";
import { QueryFailedError } from "typeorm";
import { IValidationException } from "src/common/exceptions/IValidation.exception";
import { ActionType } from "../../audit/constants/action-type";
import { LOCK_RESOURCE } from "../constants/lock.constants";

@Processor(QUEUE_INVOICE_CREATE)
export class CreateInvoiceProcessor {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly dataMappingService: DataMappingService,
    private readonly auditService: AuditTrailService,
  ) { }

  @Process({ concurrency: 5 })
  async parse(job: Job<{ dto: any, originalInvoiceId: number, source: Source }>) {
    const eInvNo = job.data.dto?.eInvoiceNo;
    const oInvNo = job.data.originalInvoiceId;
    console.log(`[${LOCK_RESOURCE.PROCESS}] | Invoice Process Start for eInvoiceNo::` + eInvNo);
    try {
      const invoiceManipulation = await this.dataMappingService.dataManipulation(job.data.dto);
      const invoiceMapping = await this.dataMappingService.dataMappingObjects(invoiceManipulation);
      const invoiceCustomChecking = await this.dataMappingService.customChecking(invoiceMapping);
      // console.log(invoiceCustomChecking)
      const createInvoiceDto = plainToClass(CreateInvoiceDto, job.data.dto);

      // Validate the DTO
      const errors = await validate(createInvoiceDto);
      // console.log('after validation', errors);
      if (errors.length < 1) {
        try {

          invoiceCustomChecking.source = await this.getEnumKeyByValue(Source, job.data.source);
          invoiceCustomChecking.originalInvoiceId = oInvNo;
          const invoiceRo = await this.invoiceService.createInvoiceAndValidateWithIrbm(invoiceCustomChecking);
          console.log(`[${LOCK_RESOURCE.PROCESS}] | ******8  Successfully invoice created. Invoice ID:: ` + invoiceRo.data.eInvoiceNumber);

        } catch (error) {
          // console.log('after validation try ERROR');
          // console.log(error)
          if (error.validationErrors) {
            await this.handleERROR(job.data.dto, error, eInvNo, oInvNo, job.data.source);
          } else {
            console.log(error)
            let validationError: ValidationError = {
              property: "Unexpected error",
              constraints: {
                message: error?.message
              }
            }
            if (error instanceof QueryFailedError) {
              validationError = {
                property: "Database ERROR",
                constraints: {
                  message: error.message
                }
              }
            } else if (error instanceof NotFoundException) {
              validationError = {
                property: "Not Found",
                constraints: {
                  message: error.message
                }
              }
            }

            const exception = new ValidationException([validationError]);
            await this.handleERROR(job.data.dto, exception, eInvNo, oInvNo, job.data.source);
          }
          return true;
        }
      } else {
        // console.log('after validation error', errors);
        const exception = new ValidationException(errors);
        await this.handleERROR(job.data.dto, exception, eInvNo, oInvNo, job.data.source);
        return true;
      }
    } catch (error) {
      console.error(error)
      if (error.validationErrors) {
        await this.handleERROR(job.data.dto, error, eInvNo, oInvNo, job.data.source);
      } else {
        const validationError: ValidationError = {
          property: "Unexpected error",
          constraints: {
            message: error?.message
          }
        }
        const exception = new ValidationException([validationError]);
        await this.handleERROR(job.data.dto, exception, eInvNo, oInvNo, job.data.source);
      }
      
      return true;
    }
  }

  async getEnumKeyByValue<T>(enumObj: T, value: string): Promise<keyof T> {
    return (Object.keys(enumObj) as Array<keyof T>).find(
      (key) => enumObj[key] === value
    );
  }

  async handleERROR(dto, err, eInvNo, originalInvoiceId, source: Source = Source.API) {
    const so = await this.getEnumKeyByValue(Source, source);
    console.log("==============handleERROR==============");
    // console.log(dto)
    // console.log('----------------')
    console.error("ERROR in eInvoiceNo :: " + eInvNo)
    console.log(err)
    console.log(err.validationErrors)
    console.log("==============handleERROR==============");
    try {
      let exception = await this.auditService.handleValidationExceptions(
        err,
        {
          body: dto,
          url: '/invoice',
          method: 'POST',
          headers: {
            'content-type': so
          },
          originalInvoiceId
        },
      );

      const errorMsg =
        exception instanceof HttpException
          ? exception.getResponse()
          : "Internal server error!";

      const status =
        exception instanceof HttpException
          ? exception.getStatus()
          : HttpStatus.INTERNAL_SERVER_ERROR;

      let message =
        typeof errorMsg === "object" &&
          errorMsg !== null &&
          errorMsg.hasOwnProperty("message")
          ? errorMsg["message"]
          : errorMsg;

      const statusCode = status || HttpStatus.INTERNAL_SERVER_ERROR;
      const finalERROR = (exception instanceof IValidationException ? exception.validationErrors : message)

      const error: any = {
        statusCode,
        timestamp: new Date().toISOString(),
        path: '/invoice',
        message:
          statusCode === HttpStatus.INTERNAL_SERVER_ERROR
            ? "Internal server error!"
            : message,
      };

      const request = {
        body: dto,
        url: '/invoice',
        method: 'POST',
        headers: {
          'content-type': so
        }
      }

      await this.auditService.saveFailedResponseLogInAuditTable(request, error, ActionType.MODIFY, err.validationErrors)
    } catch (error) {
      console.log("************************")
      console.log(error)
      console.log("************************")
    }


  }
}
