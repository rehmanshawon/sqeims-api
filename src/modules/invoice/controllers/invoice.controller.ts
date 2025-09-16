import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  Res,
  Header,
  UseInterceptors,
  UploadedFile,
  HttpStatus,
  UseGuards,
  Inject
} from "@nestjs/common";
import {
  ApiOperation,
  ApiConsumes,
  ApiBody,
  ApiSecurity,
  ApiBearerAuth,
} from "@nestjs/swagger";
import { Response } from "express";
import { ApiTags } from "src/common/constants/api-tags";
import { Paginate, PaginateQuery } from "nestjs-paginate";
import { PdfInvoiceService } from "../services/pdf-invoice.service";
import { FileInterceptor } from "@nestjs/platform-express";
import { XmlTransformer } from "src/common/decorators/xml-transformer.decorator";
import { invoiceTransformer } from "src/common/transformers/invoice.transformer";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";
import { UseRoles } from "nest-access-control";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
} from "src/modules/role/entities/permission.entity";
import { InvoiceExcelService } from "../services/invoice-excel.service";
import { AuthUser } from "src/modules/auth/decorators/auth-user.decorator";
import { UserDto } from "src/modules/users/dto/user.dto";
import InvoiceEntity from "src/modules/commons/invoice/entities/invoice.entity";
import InvoiceDetailsEntity from "src/modules/commons/invoice/entities/invoice-details.entity";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { CancelDto } from "src/modules/commons/invoice/dto/cancel.dto";
import { InvoiceRO } from "src/modules/commons/invoice/dto/create-invoice-response.dto";
import { DateRangeDto } from "src/modules/commons/invoice/dto/date-range.dto";
import { CreateInvoiceDto } from "src/modules/commons/invoice/dto/invoice.dto";
import { InvoiceDetailsResponse } from "src/modules/commons/invoice/dto/invoiceDetails.response";
import { InvoiceTemplateService } from '../services/invoice-template.service'; // Update the import
import { Source } from "src/modules/commons/invoice/entities/enum/source.enum";
import { FileParserService, JobData } from "../../commons/invoice/services/file-parser.service";
import { RetryDto } from "src/modules/commons/invoice/dto/retry.dto";
import { ExcelUploadService } from "../services/excel-upload.service";
import { IrbmService } from "src/modules/commons/irbm/services/irbm.service";
import { fileNameByInvoiceTypeAndEInvoiceNo } from "../../commons/invoice/constants/invoice-type";
import { UtilsService } from "src/shared/services/utils.service";
import { InvoiceIO } from "../services/invoice-io.service";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
type CSV_RETURN_TYPE = InvoiceEntity | InvoiceDetailsEntity | undefined;

@Controller("invoice")
@ApiSecurity("bearer")
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class InvoiceController {
  constructor(
    private readonly invoiceService: InvoiceService,
    private readonly invoiceExcelService: InvoiceExcelService,
    private readonly emailService: PdfInvoiceService,
    private readonly fileParser: FileParserService,
    @Inject(InvoiceTemplateService) // Inject the InvoiceTemplateService
    private readonly invoiceTemplateService: InvoiceTemplateService,
    private readonly irbmService: IrbmService,
    private readonly excelUploadService: ExcelUploadService,
    private readonly utilsService: UtilsService,
    private readonly pdfInvoiceService: PdfInvoiceService,
    private readonly invoiceIO: InvoiceIO,
    private readonly auditTrailService: AuditTrailService,
  ) { }

  @Get("")
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "find all invoices" })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findAll(
    @AuthUser() user: UserDto,
    @Paginate() query: PaginateQuery,
  ): Promise<any> {
    return this.invoiceService.findAll(query, user);
  }

  @Get("tree-invoices")
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "find all invoices" })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  treeInvoices(@Paginate() query: PaginateQuery): Promise<InvoiceEntity[]> {
    query.limit = Math.min(query?.limit ?? 500, 500);
    return this.invoiceService.treeInvoices(query);
  }

  @Get("get-invoice-template-data/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Get Invoice template by invoice uuid",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  async getInvoiceHtmlData(@Param("uuid") uuid: string): Promise<any> {
    console.log("=======getInvoiceHtml======", uuid);
    const invoice = await this.invoiceService.getDataForPdf(uuid);
    const payload = await this.pdfInvoiceService.buildTemplatePayload(invoice);
    return payload;
  }

  @Get("excel")
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "find one invoice" })
  @UseRoles({
    resource: PermissionResource.EXPORT_INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  @Header(
    "Content-Type",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  )
  @Header("Content-Disposition", "attachment; filename=invoices.xlsx")
  async excel(@Paginate() query: PaginateQuery, @Res() res: Response) {
    const excel = await this.invoiceExcelService.excel(query);
    await excel.xlsx.write(res);
    res.end();
  }

  @Get('get-invoice-template-file')
  @Header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
  @Header('Content-Disposition', 'attachment; filename=invoice_template.xlsx')
  async getInvoiceTemplateFile(@Res() res: Response) {
    const { fileStream, size } = await this.invoiceTemplateService.getInvoiceTemplateFile(); // Use the new service
    res.setHeader('Content-Length', size); // Set the Content-Length header
    fileStream.pipe(res);
  }

  @Get("get-invoice-pdf/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Get Invoice pdf by invoice uuid",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  }) async getInvoicePdf(
    @Param("uuid") uuid: string,
    @Res() res: Response
  ) {
    console.log("=======getInvoicePdf======", uuid)
    const invoice = await this.invoiceService.getDataForPdf(uuid);
    // const pdfOptions =this.pdfInvoiceService.getPDFOptions(invoice?.department?.templateCode)
    // const content = await this.pdfInvoiceService.generateMarkup(uuid);
    // const pdfBuffer = await this.utilsService.buildPdf(content, pdfOptions);
    const pdfBuffer = await this.pdfInvoiceService.buildPdfBuffer(uuid);
    res.set({
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': `attachment; filename="${fileNameByInvoiceTypeAndEInvoiceNo(invoice?.eInvoiceNo, invoice?.invoiceType?.invoiceTypeCode)}.pdf"`,
      'Content-Length': pdfBuffer.length,
    });
    res.send(pdfBuffer);
  }

  @Get("/count-by-submission-period")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Get count of invoices submitted within a specific period",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  async countBySubmissionPeriod(
    @Query() dateRangeDto: DateRangeDto, // expects startDate and endDate as query parameters
    @AuthUser() user: UserDto,           // optionally use the authenticated user if needed
  ): Promise<number> {
    const { startDate, endDate } = dateRangeDto;
    const count = await this.auditTrailService.countInvoicesBySubmissionPeriod(new Date(startDate), new Date(endDate));
    console.log('Invoice count:', count);  // Log the count
    return count;
  }

  @Get(":id")
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "find one invoice" })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("id") id: string): Promise<InvoiceEntity> {
    return this.invoiceService.findOne(id);
  }

  @Get("/details/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice details with error message",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getInvoiceDetailsWithError(
    @Param("uuid") uuid: string,
    @Query("year") year: string,
  ): Promise<InvoiceDetailsResponse> {
    return this.invoiceService.findInvoiceDetailsWithError(uuid, year);
  }

  @Get("/details/auditLogs/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice details with error message",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getAuditLogsDetails(
    @Param("uuid") uuid: string,
    @Query("year") year: string,
  ): Promise<InvoiceDetailsResponse> {
    return this.invoiceService.getAuditLogsDetails(uuid, year);
  }

  @Get("/details/timeline/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice details with error message",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getTimeLineResponse(
    @Param("uuid") uuid: string,
    @Query("year") year: string,
  ): Promise<InvoiceDetailsResponse> {
    return this.invoiceService.getTimeLineResponse(uuid, year);
  }

  @Get("/details/errors/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice details with error message",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getInvoiceErrorsResponse(
    @Param("uuid") uuid: string,
    @Query("year") year: string,
  ): Promise<InvoiceDetailsResponse> {
    return this.invoiceService.getInvoiceErrorsResponse(uuid, year);
  }

  @Get("eInvoiceNo/:eInvoiceNo")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice by eInvoiceNo",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOneByEInvoiceNo(
    @Param("eInvoiceNo") eInvoiceNo: string,
  ): Promise<InvoiceEntity> {
    return this.invoiceService.findByEInvoiceNoDetail(eInvoiceNo);
  }

  @Get("status/:eInvoiceNo")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice by eInvoiceNo",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findStatusByEInvoiceNo(
    @Param("eInvoiceNo") eInvoiceNo: string,
  ): Promise<InvoiceEntity> {
    return this.invoiceService.findStatusByEInvoiceNo(eInvoiceNo);
  }

  @Post("retry/:companyCode")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "find one invoice by eInvoiceNo",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  retry(
    @Body() retryDto: RetryDto,
  ): Promise<InvoiceEntity> {
    return this.invoiceService.retryEInvoiceNo(retryDto.eInvoiceNo);
  }



  // @Post("queue")
  // @ApiOperation({ tags: [ApiTags.INVOICE], summary: "create new invoice in queue" })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.INVOICE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async queue(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  // ): Promise<any> {
  //   await this.invoiceService.createJob(createInvoiceDto);
  //   return {
  //     statusCode: HttpStatus.OK,
  //     message: "The invoice received successfully."
  //   };
  // }

  // @Post()
  // @ApiOperation({ tags: [ApiTags.INVOICE], summary: "create new invoice" })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.INVOICE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async create(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  // ): Promise<InvoiceRO | any> {
  //   const invoiceProcess = await this.settingService.get("invoiceProcess")
  //   if (invoiceProcess === "yes") {
  //     await this.invoiceService.createJob(createInvoiceDto);
  //     return {
  //       statusCode: HttpStatus.OK,
  //       message: "The invoice received successfully to queue."
  //     };
  //   }
  //   else {
  //     await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  //     return {
  //       statusCode: HttpStatus.OK,
  //       message: "The invoice received successfully."
  //     }
  //   }
  // }

  @Post()
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "create new invoice" })
  @XmlTransformer(invoiceTransformer)
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  async create(
    @Body() createInvoiceDto: any,
    @Res() res: Response
  ): Promise<any> {
    if (await this.invoiceService.createOriginalPayload(createInvoiceDto, Source.API)) {
      return res.status(HttpStatus.OK).json({
        statusCode: HttpStatus.OK,
        message: "The invoice received successfully."
      });
    } else {
      return res.status(HttpStatus.BAD_REQUEST).json({
        statusCode: HttpStatus.BAD_REQUEST,
        message: "Data don't have minimum required field"
      });
    }
  }

  @Post("test-invoice")
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "create new invoice" })
  @XmlTransformer(invoiceTransformer)
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  async test_invoice(
    @Body() createInvoiceDto: CreateInvoiceDto,
  ): Promise<InvoiceRO | any> {
    await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
    return {
      statusCode: HttpStatus.OK,
      message: "The invoice received successfully."
    }
  }

  @Post("csv")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "create new invoice from csv or excel",
  })
  @UseInterceptors(FileInterceptor("file"))
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        file: {
          type: "string",
          format: "binary",
          description: "A csv or excel file containing the invoices",
        },
      },
    },
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  async createFromCsv(
    @UploadedFile() file: Express.Multer.File,
    @Res() res: any,
  ): Promise<CSV_RETURN_TYPE> {
    if (!file) {
      return res
        .status(HttpStatus.BAD_REQUEST)
        .json({ message: "Uploaded file required" });
    }

    const createInvoiceDto: CreateInvoiceDto[] = await this.fileParser.parseFile({
      fileName: file.originalname,
      content: file.buffer
    } as JobData);

    const result: any[] = [];
    for (const invoiceItem of createInvoiceDto) {
      invoiceItem.prepaymentDate = invoiceItem.prepaymentDate === '' ? null : invoiceItem.prepaymentDate;
      const { data, message } = await this.invoiceService.createInvoiceAndValidateWithIrbm(invoiceItem);
      result.push({
        data,
        message,
      })
    }

    return res.status(HttpStatus.OK).json(result);
  }

  @Post("cancel")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "cancel existing invoice, credit-note, debit-note, refund",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  cancel(
    @Body() cancelDto: CancelDto,
    // @AuthUser() user: UserEntity,
  ): Promise<InvoiceRO> {
    return this.invoiceService.cancel(cancelDto);
  }

  // @Post("debit-note")
  // @ApiOperation({
  //   tags: [ApiTags.INVOICE],
  //   summary: "Create debit note",
  // })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.DEBIT_NOTE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async debitNote(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  //   // @AuthUser() user: UserEntity,
  // ): Promise<InvoiceRO> {
  //   return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  // }

  // @Post("credit-note")
  // @ApiOperation({
  //   tags: [ApiTags.INVOICE],
  //   summary: "create credit note",
  // })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.CREDIT_NOTE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async creditNote(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  //   // @AuthUser() user: UserEntity,
  // ): Promise<InvoiceRO> {
  //   return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  // }

  // @Post("refund-note")
  // @ApiOperation({
  //   tags: [ApiTags.INVOICE],
  //   summary: "create refund note",
  // })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.REFUND_NOTE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async refundNote(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  //   // @AuthUser() user: UserEntity,
  // ): Promise<InvoiceRO> {
  //   return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  // }

  // @Post("self-billed/debit-note")
  // @ApiOperation({
  //   tags: [ApiTags.INVOICE],
  //   summary: "create self billed debit note",
  // })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.DEBIT_NOTE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async selfbilledDebitNote(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  //   // @AuthUser() user: UserEntity,
  // ): Promise<InvoiceRO> {
  //   return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  // }

  @Get("all/total-received")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Get total received e-invoices count",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  async getTotalReceivedInvoices(
    @AuthUser() user: UserDto,
    @Query() dateRangeDto: DateRangeDto,
  ): Promise<number> {
    return this.invoiceService.getTotalReceivedInvoices(
      dateRangeDto.startDate,
      dateRangeDto.endDate,
      user,
    );
  }

  @Get("all/total-validated")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Get total validated e-invoices count",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  async getTotalValidatedInvoices(
    @AuthUser() user: UserDto,
    @Query() dateRangeDto: DateRangeDto,
  ): Promise<number> {
    return this.invoiceService.getTotalValidatedInvoices(
      dateRangeDto.startDate,
      dateRangeDto.endDate,
      user,
    );
  }

  // Self Billing
  @Post("self-billed")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Create new self-billed invoice",
  })
  @XmlTransformer(invoiceTransformer)
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  async createSelfBilled(
    @Body() createInvoiceDto: CreateInvoiceDto,
    // @AuthUser() user: UserEntity,
  ): Promise<InvoiceRO> {
    return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  }

  // @Post("self-billed/refund-note")
  // @ApiOperation({
  //   tags: [ApiTags.INVOICE],
  //   summary: "create self-billedrefund note",
  // })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.REFUND_NOTE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async selfBilledRefundNote(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  // ): Promise<InvoiceRO> {
  //   return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  // }

  // @Post("self-billed/credit-note")
  // @ApiOperation({
  //   tags: [ApiTags.INVOICE],
  //   summary: "create self billed debit note",
  // })
  // @XmlTransformer(invoiceTransformer)
  // @UseRoles({
  //   resource: PermissionResource.DEBIT_NOTE,
  //   action: PermissionAction.CREATE,
  //   possession: PermissionPossession.ANY,
  // })
  // async selfbilledCreditNote(
  //   @Body() createInvoiceDto: CreateInvoiceDto,
  //   // @AuthUser() user: UserEntity,
  // ) {
  //   return await this.invoiceService.createInvoiceAndValidateWithIrbm(createInvoiceDto);
  // }

  @Post('submittoIRBM')
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "get invoice ubl from IRBM" })
  @XmlTransformer(invoiceTransformer)
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  async submittoIRBM(
    @Body() UBL: any,
  ): Promise<InvoiceRO | any> {
    return this.irbmService.submittoIRBM(UBL);
  }

  @Get("getStatusfromIRBM/:uuid")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "Get Invoice live status from IRBM",
  })
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getIRBMInviceStatus(@Param("uuid") uuid: string): Promise<any> {
    return this.irbmService.IRBMInvoiceStatus(uuid);
  }
  @Post("getUbl")
  @ApiOperation({ tags: [ApiTags.INVOICE], summary: "Convert json to ubl json" })
  @XmlTransformer(invoiceTransformer)
  @UseRoles({
    resource: PermissionResource.INVOICE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  async convertInvoiceJSONToUBL(
    @Body() createInvoiceDto: CreateInvoiceDto,
  ): Promise<InvoiceRO> {
    return await this.invoiceService.convertInvoiceJSONToUBL(createInvoiceDto);
  }

  // * Manual uploading of invoice
  @Post("excel")
  @ApiOperation({
    tags: [ApiTags.INVOICE],
    summary: "create invoice by manually uploading excel file",
  })
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(@UploadedFile() file: Express.Multer.File) {
    try {
      await this.excelUploadService.processExcel(file);
      return { message: 'File uploaded and processed successfully' };
    } catch (error) {
      // Handle errors (e.g., validation errors, parsing errors)
      return {
        message: 'Error processing file',
        error: error.message || error, // Provide a user-friendly error message
      };
    }
  }

  @Post("sftp/response/:fileName")
  @ApiOperation({
    tags: [ApiTags.SFTP],
    summary: "Archive file in sftp",
  })
  async findResponseFileByFileName(
    @Param("fileName") fileName: string,
  ) {
    try {
      return await this.invoiceIO.moveResponseFile(fileName);
    } catch (error) {
      return ({ message: 'Error processing file', error: error.message || error, });
    }
  }
}
