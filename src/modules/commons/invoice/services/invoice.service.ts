import {
  Injectable,
  BadRequestException,
  NotFoundException,
  HttpStatus,
  forwardRef,
  Inject,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Brackets, In, Raw, Repository } from "typeorm";

import { PaginateQuery } from "nestjs-paginate";
import dayjs from "dayjs";

import { TaxTypeService } from "src/modules/commons/sqeims-core/services/tax-type.service";
import { PermissionService } from "src/modules/role/services/permission.service";
import { UserDto } from "src/modules/users/dto/user.dto";
import { BuyerService } from "./buyer.service";
import { SupplierService } from "./supplier.service";
import { ShippingService } from "./shipping.service";
import { SettingService } from "../../../commons/setting/services/setting.service";
import { CommonUtility } from "../utils/common.utility";
import InvoiceEntity from "../entities/invoice.entity";
import { InvoiceListResponseDto } from "../dto/invoice-list.response";
import { InvoiceDetailsResponse, InvoiceItem } from "../dto/invoiceDetails.response";
import { AuditTrailService } from "../../audit/services/audit.service";
import AuditTrailEntity from "../../audit/entities/auditDetails.entity";
import { InvoiceProcessor } from "../processors/invoice.processor";
import { CreateInvoiceDto } from "../dto/invoice.dto";
import { Source } from "../entities/enum/source.enum";
import { CancelDto } from "../dto/cancel.dto";
import { ErrorUtils } from "../../utils/error-utils";
import { EInvoiceStatus } from "../constants/e-invoice-status";
import { InvoiceRO } from "../dto/create-invoice-response.dto";
import { LoggerService } from "src/shared/services/logger.service";
import { CommTypes } from "../../audit/constants/comm-types";
import { ValidationStatus } from "../../audit/constants/validation-status";
import { ResType } from "../../audit/constants/res-type";
import { ActionType } from "../../audit/constants/action-type";
import AuditTrailMasterEntity from "../../audit/entities/auditMaster.entity";
import { ClassificationService } from "../../sqeims-core/services/classification.service";
import { InvoiceTypeService } from "../../sqeims-core/services/invoice-type.service";
import * as forge from 'node-forge';
import { randomInt } from "crypto";
import { InjectQueue } from "@nestjs/bull";
import { Queue } from "bull";
import { InvoiceTransformer } from "src/modules/commons/irbm/services/json.transformer";
import { IrbmService } from "../../irbm/services/irbm.service";
import { IrbmUtility } from "../../irbm/utility/irbm.utility";
import InvoiceOriginalPayloadEntity from "../entities/invoice-original-payload.entity";

import { v4 as uuidv4 } from "uuid";

@Injectable()
export class InvoiceService {
  constructor(
    @InjectRepository(InvoiceEntity)
    private readonly invoiceRepository: Repository<InvoiceEntity>, // @InjectRepository(InvoiceEntity)
    private readonly buyerService: BuyerService,
    private readonly supplierService: SupplierService,
    private readonly classificationService: ClassificationService,
    private readonly shippingService: ShippingService,
    private readonly settingService: SettingService,
    private readonly auditService: AuditTrailService,
    private readonly taxTypeService: TaxTypeService,
    private readonly invoiceTypeService: InvoiceTypeService,
    private readonly permissionService: PermissionService,
    @Inject(forwardRef(() => InvoiceProcessor))
    private readonly invoiceProcessor: InvoiceProcessor,
    private readonly loggerService: LoggerService,
    private readonly transformerService: InvoiceTransformer,
    @InjectRepository(InvoiceOriginalPayloadEntity)
    private readonly invoiceOriginalPayloadRepository: Repository<InvoiceOriginalPayloadEntity>,
  ) { }

  //Create invoice and get it validated
  async createInvoiceAndValidateWithIrbm(dto: CreateInvoiceDto): Promise<InvoiceRO> {
    this.loggerService.logInfo(`InvoiceService/createInvoiceAndValidateWithIrbm invoice issuing by ${dto?.companyCode}`);
    const createResponse = await this.invoiceProcessor.create(dto);
    const response = {
      statusCode: HttpStatus.OK,
      data: {
        smarteisRefNo: createResponse?.invoice?.uuid,
        eInvoiceNumber: createResponse?.invoice?.eInvoiceNo,
        eInvoiceDate: dayjs(createResponse?.invoice?.eInvoiceDate.toISOString()).format("YYYY-MM-DD"),
        eInvoiceTime: createResponse?.invoice?.eInvoiceTime
      },
      message: "The invoice verification has been passed and in the queue to get validity from IRBM"
    }

    await this.auditService.saveAuditData(
      null,
      ValidationStatus.PASSED,
      CommTypes.REQ_RES_SQEIMS_SUPPLIER,
      ResType.RESPONSE,
      JSON.stringify(response),
      createResponse.invoice,
      ActionType.ISSUE,
      null,
      createResponse.invoice.department,
      createResponse.invoice.invoiceType
    );

    return response;


  }

  async cancel(cancelInvoiceDto: CancelDto): Promise<any> {
    let responseFromIRBM: any;
    let auditTrailMaster: AuditTrailMasterEntity | null;

    // * e2e support
    const isE2e = cancelInvoiceDto?.irbmUIN?.includes('e2e') && cancelInvoiceDto?.reason == "e2e"
    try {
      const invoice = isE2e ? (await this.findByEInvoiceNo(cancelInvoiceDto.irbmUIN)) : (await this.findByIrbmUIN(
        cancelInvoiceDto.irbmUIN,
      ));

      // check invoice exists or not
      if (!invoice) {
        throw new BadRequestException("The e-invoice number and UIN do not match and the system does not take any action");
      }

      // check invoice canceled or not
      if (
        invoice.isCanceledOrRejected &&
        invoice.eInvoiceStatus === EInvoiceStatus.CANCELLED
      ) {
        ErrorUtils.throwBadRequestException("eInvoiceStatus", "The e-invoice is already cancelled before.");
      }

      console.log(invoice.eInvoiceStatus);


      // Validation Passed: Write to audit trail
      // cancel invoice considering as just a request
      // so no need to track it as new invoice hence no need to pass the validation
      // that's why it is commented 

      if (cancelInvoiceDto.reason == 'e2e') {
        responseFromIRBM = await this.invoiceProcessor.cancelInvoice(cancelInvoiceDto, invoice, true)
      } else {
        if (invoice.eInvoiceStatus === EInvoiceStatus.VALIDATED) {
          const accptedDate = dayjs(invoice.validatedDateTime)
            .add(72, "hours")
            .toISOString();
          const currentDate = dayjs(new Date()).toISOString();
          if (accptedDate > currentDate) {

            responseFromIRBM = await this.invoiceProcessor.cancelInvoice(cancelInvoiceDto, invoice);
          }
        } else {
          throw new BadRequestException("The e-invoice is not validated yet.");
        }
      }



      // Send to IRBM: Auto updates to in-progress and valid/invalid into audit trail
      if (responseFromIRBM) {
        // Update Invoice Status
        await this.invoiceRepository.update(invoice.id, {
          eInvoiceStatus: EInvoiceStatus.CANCELLED,
          isCanceledOrRejected: true,
          reason: cancelInvoiceDto.reason,
        });
        // Audit trail > validated final
        const responseToSend = {
          irbmStatus: EInvoiceStatus.CANCELLED,
          IrbmUIN: invoice.IrbmUIN,
          invoiceNo: invoice.eInvoiceNo,
          eInvoiceDate: invoice.eInvoiceDate,
          eInvoiceTime: invoice.eInvoiceTime,
        };

        const finalSuccessResponse = {
          statusCode: HttpStatus.OK,
          data: responseToSend,
          message: "Successfully cancelled e-invoice.",
        };

        return finalSuccessResponse;
      } else {
        const finalFailedResponse = {
          statusCode: HttpStatus.BAD_REQUEST,
          data: null,
          message: "Failed to cancel eInvoice.",
        };

        return finalFailedResponse;
      }
    } catch (error) {
      console.log(error)
      throw error;
    }
  }

  //find all invoice
  async findAll(query: PaginateQuery, user: UserDto): Promise<any> {
    let adminDepartment: any
    // Get the current date
    const currentDate = dayjs();
    // Calculate the first day of the previous month
    const firstDayOfYear = currentDate.startOf("year").set("date", 1);

    // if (typeof query?.filter === "undefined") {
    //   query.filter = {
    //     issueDate: `$btw:${firstDayOfYear.format(
    //       "YYYY-DD-MM",
    //     )},${currentDate.format("YYYY-MM-DD")}`,
    //   };
    // } else if (typeof query?.filter?.issueDate === "undefined") {
    //   query.filter.issueDate = `$btw:${firstDayOfYear.format(
    //     "YYYY-DD-MM",
    //   )},${currentDate.format("YYYY-MM-DD")}`;
    // }
    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      console.log("enter")
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged in user is not associated with any entity.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }


    const itemsPerPage = await this.settingService.get("itemsPerPage");

    // query from audit trail details table
    const auditQuery = this.auditService.getLatestAuditLogsQuery(query, adminDepartment);

    const totalItems = await auditQuery.getCount();
    const audit_data = await auditQuery
      .take(query?.limit ?? Number(itemsPerPage))
      .skip(
        ((query?.page ? query.page : 1) - 1) *
        (query?.limit ?? Number(itemsPerPage)),
      )
      .getRawAndEntities();

    const mapped: Promise<InvoiceListResponseDto>[] = audit_data.entities.map(
      async (audit) => {
        console.log(audit, 'audit_data')
        let validationStatus: string =
          audit?.lastAuditTrailDetail?.validationStatus;
        if (audit?.lastAuditTrailDetail?.validationStatus == ValidationStatus.VALIDATED)
          validationStatus = ValidationStatus.VALIDATED;
        else if (
          audit?.lastAuditTrailDetail?.validationStatus == ValidationStatus.INVALID
        )
          validationStatus = ValidationStatus.INVALID;
        // const checkAllClassification = audit?.invoice?.invoiceDetail.length > 0 && audit.invoice.invoiceDetail.every((invField) => invField?.classification?.classificationCode === '004');
        return {
          eInvoiceNo: audit.eInvoiceNo,
          invoiceDate: audit?.invoice?.invoiceDate ? dayjs(audit?.invoice?.invoiceDate).format(
            "DD/MM/YYYY hh:mm:ss a",
          ) : "",
          eInvoiceDate: dayjs(audit.eInvoiceDate).format(
            "DD/MM/YYYY hh:mm:ss a",
          ),
          receivedDate: dayjs(audit.receivedDate).format(
            "DD/MM/YYYY hh:mm:ss a",
          ),
          lastActionTime: dayjs(audit?.lastAuditTrailDetail?.actionTime).format(
            "DD/MM/YYYY hh:mm:ss a",
          ),
          validationStatus,
          uuid: audit?.uuid,
          invoiceUuid: audit?.invoice?.uuid,
          // isConsolidated: checkAllClassification,
          isSelfInvoice: audit?.invoice?.isSelfInvoice,
          invoiceType: {
            invoiceTypeCode:
              audit?.lastAuditTrailDetail?.invoiceType?.invoiceTypeCode,
            invoiceTypeExample:
              audit?.lastAuditTrailDetail?.invoiceType?.invoiceTypeExample,
          },
          department: {
            id: audit?.department?.id,
            name: audit?.department?.name,
          },
        };
      },
    );

    const mappedResult = await Promise.all(mapped);
    const currentPage = query?.page ? query.page : 1;
    const items = query?.limit ?? Number(itemsPerPage);
    return this.getInvoiceListPayload(
      mappedResult,
      currentPage,
      items,
      totalItems,
    );
  }

  //find all tree invoice
  async treeInvoices(query: PaginateQuery): Promise<any> {
    try {
      const queryBuilder = this.invoiceRepository
        .createQueryBuilder("invoice")
        .leftJoinAndSelect("invoice.invoiceDetail", "invoiceDetail")
        .innerJoinAndSelect("invoiceDetail.classification", "classification")
        .leftJoinAndSelect("invoice.classification", "invClassification") // to avoid duplicate alias error
        .leftJoinAndSelect("invoice.buyer", "buyer")
        .leftJoinAndSelect("invoice.supplier", "supplier")
        .leftJoinAndSelect("invoice.childInvoices", "children")
        .leftJoinAndSelect("children.invoiceType", "children_invoiceType")
        .leftJoinAndSelect("children.taxType", "children_taxType")
        .leftJoinAndSelect("children.classification", "children_classification")
        .leftJoinAndSelect("invoice.invoiceCurrencyCode", "invoiceCurrencyCode")
        .leftJoinAndSelect("invoice.invoiceType", "invoiceType")
        .leftJoinAndSelect("invoice.paymentMode", "paymentMode")
        .leftJoinAndSelect("invoice.freqOfBilling", "freqOfBilling")
        .leftJoinAndSelect("invoice.taxType", "taxType")
        .leftJoinAndSelect("invoice.country", "country")
        .where("invoice.parentInvoiceId Is NULL");

      if (query?.search) {
        queryBuilder.andWhere(
          new Brackets((innerQb) => {
            innerQb
              .orWhere("invoice.invoiceDate = :invoiceDate", {
                invoiceDate: `${query?.search}`,
              })
              .orWhere("party.partyName LIKE :search", {
                search: `%${query?.search}%`,
              })
              .orWhere("invoice.eInvoiceNo LIKE :eInvoiceNo", {
                eInvoiceNo: `%${query?.search}%`,
              })
              .orWhere("invoice.uuid LIKE :uuid", {
                uuid: `%${query?.search}%`,
              })
              .orWhere("invoice.IrbmUIN LIKE :IrbmUIN", {
                IrbmUIN: `%${query?.search}%`,
              });
          }),
        );
      }

      const allInvoice = queryBuilder
        .orderBy("invoice.id", "DESC")
        .take(query?.limit)
        .skip(((query?.page ? query.page : 1) - 1) * query?.limit)
        .getMany();

      return allInvoice;
    } catch (error) {
      console.log(error);

      throw new BadRequestException(
        "An error occurred while fetching invoices.",
      );
    }
  }

  async findOne(uuid: string): Promise<any> {
    const queries = await this.invoiceRepository.findOne({
      relations: {
        supplier: { msicCode: true },
        buyer: true,
        auditTrails: true,
        invoiceCurrencyCode: true,
        invoiceDetail: {
          classification: true,
        },
        childInvoices: true,
        invoiceType: true,
        paymentMode: true,
        freqOfBilling: true,
        classification: true,
        country: true,
      },
      where: {
        uuid,
      },
    });

    if (!queries) {
      throw new NotFoundException("Invoice not found!");
    }

    return queries;
  }


  async findInvoiceDetailsWithError(
    uuid: string,
    year: string
  ): Promise<InvoiceDetailsResponse> {

    try {
      let invoiceResponse: InvoiceDetailsResponse

      const queryBuilder = await this.auditService.findOneByUUIDFromAuditTrailMaster(uuid)
      const eInvoiceNo = queryBuilder.eInvoiceNo;
      const auditLogMasterData = await this.auditService.findAuditTrailMasterByEInvoiceNoAndYear(eInvoiceNo, year) ?? [];

      // invoice related
      if (auditLogMasterData?.[0].lastAuditTrailDetail?.validationStatus == ValidationStatus.FAILED) {
        const auditLog = await this.auditService.findAuditLogsAuditLogMasterByInvoiceNoAndYear(eInvoiceNo, year) ?? [];
        const failLog = auditLog?.[0] ?? new AuditTrailMasterEntity();
        invoiceResponse = await this.getFailInvoiceFromInvoicePayload(
          failLog?.lastAuditTrailDetail?.originalPayload || null,
        );
        invoiceResponse.eInvoiceStatus = failLog?.lastAuditTrailDetail?.validationStatus;

        invoiceResponse.errors = (auditLog ?? []).map((item) => {
          return {
            validationError: item?.lastAuditTrailDetail?.validationError ? JSON.parse(item.lastAuditTrailDetail.validationError) : null, actionTime: item?.lastAuditTrailDetail?.actionTime,
          };
        });
      } else {
        invoiceResponse = await this.getInvoiceDetailsResponse(eInvoiceNo, year);
      }
      // console.log(invoiceResponse);
      // Calculated from line items
      const invoiceTotalDiscountAmount = (invoiceResponse?.invoiceItems ?? []).reduce((acc, curr) => {
        return acc + CommonUtility.roundToTwoDecimalPlaces(curr?.totalDiscountAmount)
      }, 0)

      invoiceResponse.totalDiscountAmount = invoiceTotalDiscountAmount

      return invoiceResponse;
    } catch (error) {
      console.log(error)
      throw new BadRequestException(
        `The error happened is ${error}`
      );
    }
  }

  async getAuditLogsDetails(uuid: string,
    year: string,
  ): Promise<any> {
    try {
      const queryBuilder = await this.auditService.findOneByUUIDFromAuditTrailMaster(uuid)
      const eInvoiceNo = queryBuilder.eInvoiceNo;
      let fullAuditLog: any[] = [];

      const auditLog = await this.auditService.findAllBYInvoiceNoAndYear(eInvoiceNo, year) ?? [];
      const failedLog = [];
      const withoutFailed = [];
      const fullfailedLog = [];
      const fullpassedLog = [];

      for (let i = 0; i < auditLog.length; i++) {
        const current = auditLog[i];
        const next = auditLog[i + 1];

        if (next?.validationStatus === 'failed') {
          failedLog.push(current, next);
          i++;
        } else {
          withoutFailed.push(current);
        }
      }

      if (withoutFailed.length > 0) {
        fullpassedLog.push(
          withoutFailed.map(item => ({
            actionTime: item?.actionTime,
            validationStatus: item?.validationStatus,
            validationError: JSON.parse(item?.validationError),
            reqResPayload: JSON.parse(item?.reqResPayload),
            resType: item?.resType,
            commTypes: item?.commTypes,
          }))
        );
      }

      for (let i = 0; i < failedLog.length; i += 2) {
        const element = failedLog[i];
        const elementF = failedLog[i + 1];

        if (element?.validationStatus === 'received') {
          fullfailedLog.push([
            {
              actionTime: element?.actionTime,
              validationStatus: element?.validationStatus,
              validationError: JSON.parse(element?.validationError),
              reqResPayload: JSON.parse(element?.reqResPayload),
              resType: element?.resType,
              commTypes: element?.commTypes,
            },
            {
              actionTime: elementF?.actionTime,
              validationStatus: elementF?.validationStatus,
              validationError: JSON.parse(elementF?.validationError),
              reqResPayload: JSON.parse(elementF?.reqResPayload),
              resType: elementF?.resType,
              commTypes: elementF?.commTypes,
            },
          ]);
          fullfailedLog.reverse();
        }
      }
      fullAuditLog.push(...fullpassedLog, ...fullfailedLog)
      return fullAuditLog;
    } catch (error) {
      console.log(error)
      throw new BadRequestException(
        `The error happened is ${error}`
      );
    }
  }

  async getInvoiceDetailsResponse(
    eInvoiceNo: string,
    year: string,
  ): Promise<InvoiceDetailsResponse> {

    try {

      const invoice: InvoiceEntity = await this.invoiceRepository.findOne({
        where: {
          eInvoiceNo,
        },
        relations: {
          supplier: { msicCode: true, country: true, state: true },
          buyer: { country: true, state: true },
          invoiceCurrencyCode: true,
          invoiceDetail: {
            classification: true,
            measurement: true,
          },
          shippingDetails: { country: true, state: true },
          invoiceType: true,
          paymentMode: true,
          freqOfBilling: true,
          originalInvoices: true,
          parentInvoice: { invoiceType: true },
          extraFields: true
        },
      });
      if (!invoice) {
        return new InvoiceDetailsResponse();
      }

      const childInvoices: InvoiceEntity[] = await this.findAllByOriginalIrbmUIN(
        invoice?.IrbmUIN,
      );

      let originalInvoiceRef = [];
      if (invoice.originalInvoices) {
        originalInvoiceRef = invoice?.originalInvoices.map(invoice => invoice.eInvoiceNo);
      }




      const childInvoiceResponse: InvoiceDetailsResponse[] = childInvoices.map(
        (item) => {
          return {
            ...new InvoiceDetailsResponse(),
            uuid: item.uuid,
            eInvoiceNo: item.eInvoiceNo,
            invoiceType: item?.invoiceType?.invoiceTypeExample,
            eInvoiceDate: item?.eInvoiceDate,
            eInvoiceTime: item?.eInvoiceTime,

          };
        },
      );

      const checkAllClassification = invoice.invoiceDetail.length > 0 && invoice.invoiceDetail.every((invField) => invField?.classification?.classificationCode === '004');
      const qrCodeLink = (invoice && invoice?.IrbmUIN && invoice?.IrbmLongID) ? CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID) : '';
      let invoiceDetails = {
        ...new InvoiceDetailsResponse(),
        uuid: invoice.uuid,
        eInvoiceNo: invoice.eInvoiceNo,
        invoiceType: invoice?.invoiceType?.invoiceTypeExample,
        invoiceVersion: invoice?.invoiceVersion,
        IrbmUIN: invoice?.IrbmUIN,
        IrbmLongID: invoice?.IrbmLongID,
        originalInvRefNo: originalInvoiceRef,
        originaleInvoiceDate: invoice?.parentInvoice?.eInvoiceDate,
        validatedDateTime: invoice?.validatedDateTime,
        eInvoiceDate: invoice?.eInvoiceDate,
        eInvoiceTime: invoice?.eInvoiceTime,
        invoiceDate: invoice?.invoiceDate,
        isSelfInvoice: invoice?.isSelfInvoice,
        totalAdditionalDiscountAmount: invoice?.totalAdditionalDiscountAmount || 0,
        totalPayableAmount: invoice?.totalPayableAmount || 0,
        isConsolidated: checkAllClassification,
        supplier: this.supplierService.getSupplierResponseFromSupplier(
          invoice?.supplier,
        ),
        buyer: this.buyerService.getBuyerResponseFromBuyer(invoice?.buyer),
        taxExemptionDetails: {
          amountExemptedTax: invoice?.amountExemptedTax,
          detailsOfExemption: invoice?.detailsOfTaxExemtion,
        },

        shippingDetails: {
          ...this.shippingService.getShippingResponseFromShipping(
            invoice?.shippingDetails,
          ),
          incoterms: invoice?.incoterms,
          refNoOfCustomForm_1_9_etc: invoice?.refNoOfCustomForm_1_9_etc,
        },
        billingDetails: {
          freqOfBill: invoice?.freqOfBilling?.freqOfBillTypeDescription,
          billingStartDate: invoice?.billingStartDate,
          billingEndDate: invoice?.billingEndDate,
          paymentMode: invoice?.paymentMode?.paymentMethodDescription,
          paymentTerms: invoice?.paymentTerms,
          prepaymentAmount: invoice?.prepaymentAmount,
          prepaymentDate: invoice?.prepaymentDate,
          prepaymentTime: invoice?.prepaymentTime,
          prepaymentReferenceNumber: invoice?.prepaymentReferenceNumber,
          billRefNumber: invoice?.billRefNumber,
        },
        eInvoiceStatus: invoice.eInvoiceStatus,
        currency: invoice?.invoiceCurrencyCode?.currencyCode,
        exchangeRate: invoice?.exchangeRate,
        subTotal: invoice?.subTotal,
        totalExcludingTax: invoice?.totalExcludingTax,
        totalIncludingTax: invoice?.totalIncludingTax,
        qrCodeLink: qrCodeLink,
        issuerDigitalSignature: invoice?.issuerDigitalSignature?.toString(),
        invoiceItems: await Promise.all(
          invoice.invoiceDetail.map(async (item) => {
            let taxTypeCode, taxTypeDescription = {};
            if (item?.taxAmountDetails !== null) {
              let taxData = await this.taxTypeService.getTaxTypeEntity((item?.taxAmountDetails[0] as any)?.taxType);
              if (taxData) {
                taxTypeCode = taxData.taxTypeCode
                taxTypeDescription = taxData.taxTypeDescription
              }
            }
            return {
              productDescription: item?.productDescription,
              classification: {
                classificationCode: item?.classification?.classificationCode,
                classificationDescription: item?.classification?.classificationDescription,
                extraAllowedTexts: item?.classification?.extraAllowedTexts
              },
              productTariffCode: item?.productTariffCode,
              quantity: item?.quantity,
              unitPrice: item?.unitPrice,
              totalDiscountDetails: {
                discountAmount: item?.totalDiscountDetails !== null ? (item?.totalDiscountDetails[0] as any)?.discountAmount : 0,
                discountRate: item?.totalDiscountDetails !== null ? (item?.totalDiscountDetails[0] as any)?.discountRate : 0,
              },
              totalDiscountAmount: item?.totalDiscountAmount,
              taxAmount: item?.taxAmount || item?.taxAmountDetails !== null ? (item?.taxAmountDetails[0] as any)?.amount : 0,
              taxRate: item?.taxAmountDetails?.length ? (item.taxAmountDetails[0] as any)?.rate : 0,
              subTotal: item?.subTotal,
              taxTypeCode: item?.taxAmountDetails !== null ? taxTypeCode : '',
              taxTypeDescription: item?.taxAmountDetails !== null ? taxTypeDescription : '',
              measurement: item?.measurement?.measurementName,
            }
          }),
        ),
        childInvoiceList: childInvoiceResponse,
        extraFields: invoice?.extraFields
      }
      return invoiceDetails;

    } catch (error) {
      console.error(error);
      throw new Error(error);
    }
  }

  async getTimeLineResponse(uuid: string,
    year: string,): Promise<any> {
    const queryBuilder = await this.auditService.findOneByUUIDFromAuditTrailMaster(uuid)
    console.log({queryBuilder})
    const eInvoiceNo = queryBuilder.eInvoiceNo;
    const auditLog = await this.auditService.findAuditLogsFromAuditLogDetailsBYInvoiceNoAndYear(eInvoiceNo, year) ?? [];
    const auditLogMasterData = await this.auditService.findAuditTrailMasterByEInvoiceNoAndYear(eInvoiceNo, year) ?? [];

    const groupedByValidationStatus = auditLog.reduce((acc, curr) => {
      const { validationStatus } = curr;
      if (!acc[validationStatus]) {
        acc[validationStatus] = [];
      }
      acc[validationStatus].push(curr);
      return acc;
    }, {});


    if (
      auditLogMasterData[0]?.lastAuditTrailDetail?.validationStatus == ValidationStatus.FAILED &&
      groupedByValidationStatus["failed"]
    ) {
      delete groupedByValidationStatus["passed"];
      delete groupedByValidationStatus["invalid"];
      delete groupedByValidationStatus["requested"];
      delete groupedByValidationStatus["rejected"];
      delete groupedByValidationStatus["received"];
      delete groupedByValidationStatus["submitted"];
    }

    if (
      auditLogMasterData[0]?.lastAuditTrailDetail?.validationStatus == ValidationStatus.PASSED &&
      groupedByValidationStatus["passed"]
    ) {
      delete groupedByValidationStatus["failed"];
      delete groupedByValidationStatus["received"];
    }
    if (
      auditLogMasterData[0]?.lastAuditTrailDetail?.validationStatus == ValidationStatus.VALIDATED &&
      groupedByValidationStatus["validated"]
    ) {
      delete groupedByValidationStatus["failed"];
      delete groupedByValidationStatus["received"];
      delete groupedByValidationStatus["requested"];
      delete groupedByValidationStatus["invalid"];
    }
    if (
      auditLogMasterData[0]?.lastAuditTrailDetail?.validationStatus == ValidationStatus.INVALID &&
      groupedByValidationStatus["invalid"]
    ) {
      delete groupedByValidationStatus["failed"];
      delete groupedByValidationStatus["received"];
      delete groupedByValidationStatus["requested"];
    }
    if (
      auditLogMasterData[0]?.lastAuditTrailDetail?.validationStatus == ValidationStatus.SUBMITTED &&
      groupedByValidationStatus["submitted"]
    ) {
      delete groupedByValidationStatus["failed"];
      delete groupedByValidationStatus["received"];
      delete groupedByValidationStatus["requested"];
    }
    if (
      auditLogMasterData[0]?.lastAuditTrailDetail?.validationStatus == ValidationStatus.CANCELLED &&
      groupedByValidationStatus["cancelled"]) {
      delete groupedByValidationStatus["validated-final"];
    }


    // Sorting each group by actionTime
    for (const key in groupedByValidationStatus) {
      groupedByValidationStatus[key].sort(
        (a, b) => b.actionTime?.getTime() - a.actionTime?.getTime(),
      );
    }

    // Getting top element from each group
    const topElements: any[] = [];
    for (const key in groupedByValidationStatus) {
      if (groupedByValidationStatus[key].length > 0) {
        const audit: AuditTrailEntity = groupedByValidationStatus[key][0];
        topElements.push({
          actionTime: audit.actionTime,
          validationStatus: audit.validationStatus,
        });
      }
    }
    return topElements.sort(
      (a, b) => a.actionTime?.getTime() - b.actionTime?.getTime(),
    );
  }

  async getInvoiceErrorsResponse(uuid: string,
    year: string): Promise<any> {
    try {
      const queryBuilder = await this.auditService.findOneByUUIDFromAuditTrailMaster(uuid)
      console.log({queryBuilder})
      const eInvoiceNo = queryBuilder.eInvoiceNo;
      const auditLog = await this.auditService.findAuditLogsFromAuditLogDetailsBYInvoiceNoAndYear(eInvoiceNo, year) ?? [];
      const failAuditLog: AuditTrailEntity[] = auditLog
        .filter((item) => item.validationStatus === "failed" || item.validationStatus === 'rejected' || item.validationStatus === 'invalid')
        .sort((a, b) => b.actionTime.getTime() - a.actionTime.getTime());
      const errors = (failAuditLog ?? []).map((item) => {
        return {
          validationError: JSON.parse(item?.validationError),
          actionTime: item?.actionTime,
        };
      });
      return errors;
    } catch (error) {
      console.error(error)
      throw new BadRequestException(
        `The error happened is ${error}`
      );
    }


  }



  async findStatusByEInvoiceNo(eInvoiceNo: string): Promise<any> {
    try {

      const invoice: InvoiceEntity = await this.invoiceRepository.findOne({
        where: {
          eInvoiceNo: eInvoiceNo,
        },
        relations: {
          supplier: { msicCode: true },
          buyer: true,
          invoiceCurrencyCode: true,
          invoiceDetail: {
            classification: true,
            measurement: true,
          },
          shippingDetails: true,
          invoiceType: true,
          paymentMode: true,
          freqOfBilling: true,
          department: true,
          parentInvoice: { invoiceType: true },
        },
      });

      let eInvoicStatusResponse: any = {}
      if (!invoice) {
        const failedInvoice = await this.auditService.getInvalidInvoiceDataByEInvoiceNo(eInvoiceNo)
        // console.log(failedInvoice)
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.FAILED,
            eInvoiceNumber: eInvoiceNo,
            eInvoiceDate: failedInvoice.eInvoiceDate
          },
          message: JSON.parse(failedInvoice.validationError)
        }
        if (!failedInvoice) {
          throw new BadRequestException('Invoice not found')
        }
        return eInvoicStatusResponse
      }
      if (invoice.eInvoiceStatus == EInvoiceStatus.VALIDATED) {
        const qrCode = CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID)
        const documentDigestMd = forge.md.sha256.create();
        documentDigestMd.update(qrCode, 'utf8');
        const documentDigestValue = forge.util.encode64(documentDigestMd.digest().getBytes());
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.VALIDATED,
            UUID: invoice.IrbmUIN,
            longId: invoice.IrbmLongID,
            dateOfValidation: dayjs(invoice.validatedDateTime).format('YYYY-MM-DD'),
            timeOfValidation: dayjs(invoice.validatedDateTime).format('HH:mm:ss'),
            qrCodeLink: qrCode,
            encodedQrCode: documentDigestValue,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,

          },
          message: "Successfully Validated invoice by IRBM."
        }
      } else if (invoice.eInvoiceStatus == EInvoiceStatus.ACCEPTED) {
        const qrCode = CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID)
        const documentDigestMd = forge.md.sha256.create();
        documentDigestMd.update(qrCode, 'utf8');
        const documentDigestValue = forge.util.encode64(documentDigestMd.digest().getBytes());
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.ACCEPTED,
            UUID: invoice.IrbmUIN,
            longId: invoice.IrbmLongID,
            dateOfValidation: dayjs(invoice.validatedDateTime).format('YYYY-MM-DD'),
            timeOfValidation: dayjs(invoice.validatedDateTime).format('HH:mm:ss'),
            qrCodeLink: qrCode,
            encodedQrCode: documentDigestValue,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,

          },
          message: "Successfully Accepted invoice by IRBM."
        }
        // } else if (invoice.eInvoiceStatus == eInvoiceStatus.FAILED) {
        //   eInvoicStatusResponse = {
        //     eInvoiceStatus: eInvoiceStatus.FAILED,
        //   }
      } else if (invoice.eInvoiceStatus == EInvoiceStatus.CANCELLED) {
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.CANCELLED,
            UUID: invoice.IrbmUIN,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: "Successfully cancelled invoice by IRBM."
        }
      } else if (invoice.eInvoiceStatus == EInvoiceStatus.INVALID) {
        const invalidInvoice = await this.auditService.getInvalidInvoiceDataByEInvoiceNo(eInvoiceNo)

        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.INVALID,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,

          },
          message: JSON.parse(invalidInvoice?.validationError ?? "[]")
        }

      } else if (invoice.eInvoiceStatus === EInvoiceStatus.REJECTED) {
        const invalidInvoice = await this.auditService.getInvalidInvoiceDataByEInvoiceNo(eInvoiceNo)

        eInvoicStatusResponse = {
          statusCode: HttpStatus.BAD_REQUEST,
          data: {
            eInvoiceStatus: EInvoiceStatus.REJECTED,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: JSON.parse(invalidInvoice?.validationError ?? "[]")
        }
      }
      else if (invoice.eInvoiceStatus == EInvoiceStatus.SUBMITTED) {

        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.SUBMITTED,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: "This invoice is already submitted to IRBM and still in prograss for IRBM validation"
        }

      }
      else if (invoice.eInvoiceStatus == EInvoiceStatus.PASSED) {

        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.PASSED,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: "This invoice is verified by SMARTeiS and still in prograss for IRBM validation"
        }

      }
      else {

        eInvoicStatusResponse = {
          eInvoiceStatus: 'Processing..'
        }

      }

      return eInvoicStatusResponse;

    } catch (error) {

      throw new BadRequestException(
        `The error happened is ${error}`
      );

    }


  }

  async retryEInvoiceNo(eInvoiceNo: string): Promise<any> {
    try {
      const invoice: InvoiceEntity = await this.invoiceRepository.findOne({
        where: {
          eInvoiceNo: eInvoiceNo,
        },
        relations: {
          supplier: { msicCode: true },
          buyer: true,
          invoiceCurrencyCode: true,
          invoiceDetail: {
            classification: true,
            measurement: true,
          },
          shippingDetails: true,
          invoiceType: true,
          paymentMode: true,
          freqOfBilling: true,
          department: true,
          parentInvoice: { invoiceType: true },
        },
      });

      if (!invoice) throw new BadRequestException('Invoice is not found')

      let eInvoicStatusResponse: any = {}
      if (invoice.eInvoiceStatus == EInvoiceStatus.VALIDATED) {
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.VALIDATED,
            UUID: invoice.IrbmUIN,
            longId: invoice.IrbmLongID,
            dateOfValidation: dayjs(invoice.validatedDateTime).format('YYYY-MM-DD'),
            timeOfValidation: dayjs(invoice.validatedDateTime).format('HH:mm:ss'),
            qrCodeLink: CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID),
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,

          },
          message: "Successfully Validated invoice by IRBM."
        }
      } else if (invoice.eInvoiceStatus == EInvoiceStatus.ACCEPTED) {
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.ACCEPTED,
            UUID: invoice.IrbmUIN,
            longId: invoice.IrbmLongID,
            dateOfValidation: dayjs(invoice.validatedDateTime).format('YYYY-MM-DD'),
            timeOfValidation: dayjs(invoice.validatedDateTime).format('HH:mm:ss'),
            qrCodeLink: CommonUtility.generateQrCodeLink(invoice?.IrbmUIN, invoice?.IrbmLongID),
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,

          },
          message: "Successfully Accepted invoice by IRBM."
        }
      } else if (invoice.eInvoiceStatus == EInvoiceStatus.CANCELLED) {
        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.CANCELLED,
            UUID: invoice.IrbmUIN,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: "Successfully cancelled invoice by IRBM."
        }
      } else if (invoice.eInvoiceStatus == EInvoiceStatus.INVALID) {
        const invalidInvoice = await this.auditService.getInvalidInvoiceDataByEInvoiceNo(eInvoiceNo)

        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.INVALID,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,

          },
          message: JSON.parse(invalidInvoice?.validationError ?? "[]")
        }

      } else if (invoice.eInvoiceStatus === EInvoiceStatus.REJECTED) {
        const invalidInvoice = await this.auditService.getInvalidInvoiceDataByEInvoiceNo(eInvoiceNo)

        eInvoicStatusResponse = {
          statusCode: HttpStatus.BAD_REQUEST,
          data: {
            eInvoiceStatus: EInvoiceStatus.REJECTED,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: JSON.parse(invalidInvoice?.validationError ?? "[]")
        }
      }
      else if (invoice.eInvoiceStatus == EInvoiceStatus.SUBMITTED) {

        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.SUBMITTED,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: "This invoice is already submitted to IRBM and still in prograss for IRBM validation"
        }

      }
      else if (invoice.eInvoiceStatus == EInvoiceStatus.PASSED) {

        eInvoicStatusResponse = {
          statusCode: HttpStatus.OK,
          data: {
            eInvoiceStatus: EInvoiceStatus.PASSED,
            eInvoiceNumber: invoice.eInvoiceNo,
            eInvoiceDate: invoice.eInvoiceDate,
            eInvoiceTime: invoice.eInvoiceTime,
          },
          message: "This invoice is verified by SMARTeiS and still in prograss for IRBM validation"
        }

      }
      else {

        eInvoicStatusResponse = {
          eInvoiceStatus: 'Processing..'
        }

      }
      if (
        eInvoicStatusResponse.data.eInvoiceStatus === EInvoiceStatus.VALIDATED ||
        eInvoicStatusResponse.data.eInvoiceStatus === EInvoiceStatus.ACCEPTED
      ) {
        const auditDetails = await this.auditService.findOneBYInvoiceNo(eInvoiceNo);
        for (let index = 0; index < auditDetails.length; index++) {
          if (auditDetails[index].validationStatus === ValidationStatus.PASSED) {
            eInvoicStatusResponse.requestedInvoice = auditDetails[index].invoice;
            break;
          }
        }
      }
      return eInvoicStatusResponse;

    } catch (error) {

      throw new BadRequestException(
        `The error happened is ${error}`
      );

    }


  }

  async getDataForPdf(uuid: string): Promise<any> {
    try {
      const invoiceData = await this.invoiceRepository.findOne({
        where: { uuid },
        relations: {
          invoiceDetail: {
            classification: true,
            // currency: true,
            // taxType: true,
          },
          shippingDetails: true,
          supplier: {
            country: true,
            state: true,
            msicCode: true,
          },
          buyer: {
            country: true,
            state: true,
          },
          department: {
            country: true,
            state: true,
          },
          invoiceCurrencyCode: true,
          paymentMode: true,
          classification: true,
          invoiceType: true,
        },
      });
      return invoiceData;
    } catch (err: any) {
      console.error(err);
      throw new BadRequestException(err.response);
    }
  }

  async findAllByOriginalIrbmUIN(
    originalIrbmUIN: string,
  ): Promise<InvoiceEntity[]> {
    if (!originalIrbmUIN) return [];

    const invoiceList = await this.invoiceRepository.find({
      relations: {
        invoiceType: true,
      },
      where: { origIrbmUIN: originalIrbmUIN },
    });
    return invoiceList;
  }

  async findAllForPdf(departmentIds: number[]): Promise<InvoiceEntity[]> {
    const invoiceList: InvoiceEntity[] = await this.invoiceRepository.find({
      where: {
        IrbmLongID: Raw(alias => `${alias} IS NOT NULL AND ${alias} != ''`),
        isGeneratedPdf: false,
        department: {
          id: In(departmentIds)  // Use In() to filter invoices where department id is in the list of department ids
        }
      },
      relations: { department: true, invoiceType: true }
    });

    return invoiceList;
  }

  async findAllForOutboundJson(departmentIds: number[]): Promise<InvoiceEntity[]> {
    const invoiceList: InvoiceEntity[] = await this.invoiceRepository.find({
      where: {
        IrbmLongID: Raw(alias => `${alias} IS NOT NULL AND ${alias} != ''`),
        isGeneratedOutboundJson: false,
        department: {
          id: In(departmentIds)  // Use In() to filter invoices where department id is in the list of department ids
        }
      },
      relations: { department: true, invoiceType: true }
    });

    return invoiceList;
  }

  async updateManyByIrbmUIN(IrbmUINs: string[]): Promise<any> {
    return await this.invoiceRepository.update({ IrbmUIN: In(IrbmUINs) } as any, { isGeneratedPdf: true });
  }

  async updateManyOutboundJsonStatusByIrbmUIN(IrbmUINs: string[]): Promise<any> {
    return await this.invoiceRepository.update({ IrbmUIN: In(IrbmUINs) } as any, { isGeneratedOutboundJson: true });
  }

  async findAllByOriginalInvRefNo(
    orginalInvoiceNo: string,
  ): Promise<InvoiceEntity[]> {
    if (!orginalInvoiceNo) return [];

    const invoiceList = await this.invoiceRepository.find({
      relations: {
        invoiceType: true,
      },
      where: { uuid: orginalInvoiceNo },
    });
    return invoiceList;
  }

  async findByEInvoiceNo(eInvoiceNo: string): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository.findOne({
      where: { eInvoiceNo: eInvoiceNo },
      relations: { invoiceType: true, },
    });

    return existingInvoice;
  }
  async findOneByDto(dto: CreateInvoiceDto): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository.findOne({
      where: {
        eInvoiceNoYear: `${dto.eInvoiceNo}-${dayjs(
          dto.eInvoiceDate,
          "YYYY",
        ).year()}-${dto.companyCode}`
      },
      relations: [
        'invoiceDetail',
      ]
    });

    return existingInvoice;
  }

  async findByEInvoiceNoType(eInvoiceNo: string): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository.findOne({
      relations: {
        invoiceType: true,
      },
      where: { eInvoiceNo: eInvoiceNo },
    });

    return existingInvoice;
  }

  async getExistingInvoiceInSameYear(
    eInvoiceNo: string,
    year: number,
    departmentName: string
  ): Promise<InvoiceEntity | undefined> {
    const existingInvoice = await this.invoiceRepository
      .createQueryBuilder("invoice")
      .leftJoinAndSelect("invoice.department", "department")
      .where("invoice.eInvoiceNo = :eInvoiceNo", { eInvoiceNo })
      .andWhere("YEAR(invoice.eInvoiceDate) = :year", { year })
      .andWhere("department.companyCode = :departmentName", { departmentName })
      .orWhere("invoice.eInvoiceNoYear= :eInvoiceNoYear", { eInvoiceNoYear: `${eInvoiceNo}-${year}-${departmentName}` })
      .orderBy("invoice.updatedAt", "DESC")
      .limit(1)
      .getOne();

    return existingInvoice;
  }

  async getInvoiceWithTypeInSameYear(
    eInvoiceNo: string,
    year: number,
  ): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository
      .createQueryBuilder("invoice")
      .leftJoinAndSelect("invoice.invoiceType", "invoiceType")
      .where("invoice.eInvoiceNo = :eInvoiceNo", { eInvoiceNo })
      .andWhere("YEAR(invoice.eInvoiceDate) = :year", { year })
      .orderBy("invoice.updatedAt", "DESC")
      .limit(1)
      .getOne();

    return existingInvoice;
  }

  async getInvoicesForCancel(eInvoiceNo: string): Promise<InvoiceEntity[]> {
    const year = dayjs().year();

    const invoices = await this.invoiceRepository
      .createQueryBuilder("invoice")
      .leftJoinAndSelect("invoice.invoiceType", "invoiceType")
      .where("invoice.eInvoiceNo = :eInvoiceNo", { eInvoiceNo })
      .andWhere("YEAR(invoice.validatedDateTime) = :year", {
        year,
      })
      .getMany();

    return invoices;
  }

  async findByEInvoiceNoDetail(eInvoiceNo: string): Promise<any> {
    const queries = await this.invoiceRepository.findOne({
      relations: {
        supplier: { msicCode: true },
        buyer: true,
        auditTrails: true,
        invoiceCurrencyCode: true,
        invoiceDetail: {
          // hsCode: true,
          // currency: true,
          classification: true,
          // taxType: true,
        },
        childInvoices: true,
        // partyMsicCode: true,
        invoiceType: true,
        paymentMode: true,
        freqOfBilling: true,
        //buyerType: true,
        // taxType: true,
        classification: true,
        country: true,
      },
      where: {
        eInvoiceNo,
      },
    });

    if (!queries) {
      throw new NotFoundException("Invoice not found!");
    }

    return queries;
  }

  async findByIrbmUIN(irbmUIN: string): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository.findOne({
      relations: {
        invoiceDetail: true,
        invoiceType: true,
        invoiceCurrencyCode: true,
        department: true
      },
      where: { IrbmUIN: irbmUIN },
    });
    return existingInvoice;
  }
  async findByOriginalInvRefNo(orginalInvoiceNo: string): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository.findOne({
      relations: {
        invoiceDetail: true,
        invoiceType: true,
      },
      where: { IrbmUIN: orginalInvoiceNo },

    });


    return existingInvoice;
  }
  async update(id: number, data: any) {
    await this.invoiceRepository.update(id, data);
  }

  async getTotalReceivedInvoices(
    startDate: string,
    endDate: string,
    user: UserDto,
  ): Promise<number> {
    let adminDepartment: any
    const parsedStartDate = new Date(startDate);
    const parsedEndDate = new Date(endDate);
    parsedEndDate.setDate(parsedEndDate.getDate() + 1);
    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    let departmentId;
    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      console.log("enter")
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged-in user is not associated with any department.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }

    console.log({ adminDepartment })

    return this.auditService.getTotalReceivedInvoiceCount(
      parsedStartDate,
      parsedEndDate,
      departmentId,
      adminDepartment
    );
  }

  async getTotalValidatedInvoices(
    startDate: string,
    endDate: string,
    user: UserDto,
  ): Promise<number> {
    let adminDepartment: any
    const parsedStartDate = new Date(startDate);
    const parsedEndDate = new Date(endDate);
    parsedEndDate.setDate(parsedEndDate.getDate() + 1);
    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);
    let departmentId;
    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      console.log("enter")
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged-in user is not associated with any department.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }
    return this.auditService.getTotalValidatedInvoiceCount(
      parsedStartDate,
      parsedEndDate,
      departmentId,
      adminDepartment
    );
  }

  async getFailInvoiceFromInvoicePayload(
    payload: string,
  ): Promise<InvoiceDetailsResponse> {
    if (!payload) {
      return new InvoiceDetailsResponse();
    }

    const jsonObject = JSON.parse(payload)


    let invoiceItems: InvoiceItem[] = []
    if (Array.isArray(jsonObject["invoiceDetails"])) {
      invoiceItems = await Promise.all(
        jsonObject["invoiceDetails"]?.map(async (item) => {
          const { taxTypeCode, taxTypeDescription } =
            (await this.taxTypeService.getTaxTypeEntity(item?.taxType)) || {};

          return {
            ...new InvoiceItem(),
            productDescription: item?.productDescription,
            quantity: item?.quantity,
            unitPrice: item?.unitPrice,
            totalDiscountAmount: item?.totalDiscountAmount,
            taxAmount: item?.taxAmount,
            taxRate: item?.taxAmountDetails?.length ? item.taxAmountDetails[0]?.rate : 0,
            taxTypeCode,
            taxTypeDescription,
            classification:
              await this.classificationService.getClassificationByCode(
                item?.classification ?? null,
              ),
            totalDiscountDetails:item?.totalDiscountDetails,
            subTotal: item?.subTotal,
          };
        }),
      );
    }

    let invocieType = await this.invoiceTypeService.getInvoiceTypeEntity(jsonObject.invoiceType.invoiceTypeCode);
    return {
      ...new InvoiceDetailsResponse(),
      eInvoiceNo: jsonObject["eInvoiceNo"],
      invoiceType: invocieType?.invoiceTypeExample || jsonObject["invoiceType"],
      eInvoiceDate: jsonObject["eInvoiceDate"],
      eInvoiceTime: jsonObject["eInvoiceTime"],
      invoiceVersion: jsonObject["invoiceVersion"],
      classification: jsonObject["classification"],
      currency: jsonObject["invoiceCurrencyCode"],
      originalInvRefNo: jsonObject["originalIrbmUIN"],
      exchangeRate: jsonObject["exchangeRate"],
      subTotal: jsonObject["subTotal"],
      totalExcludingTax: jsonObject["totalExcludingTax"],
      totalIncludingTax: jsonObject["totalIncludingTax"],
      issuerDigitalSignature: jsonObject["issuerDigitalSignature"],
      supplier:
        await this.supplierService.getSupplierResponseFromSupplierPayload(
          jsonObject?.supplierDetails ?? null,
        ),
      buyer: await this.buyerService.getBuyerResponseFromBuyerPayload(
        jsonObject?.buyerDetails ?? null,
      ),
      invoiceItems: invoiceItems,
    };
  }

  private getInvoiceListPayload(
    filtered: any[],
    currentPage: number,
    itemsPerPage: number,
    totalItems: number,
  ) {
    return {
      data: filtered,
      meta: {
        currentPage,
        itemsPerPage,
        totalItems,
        totalPages: Math.ceil(filtered.length / itemsPerPage),
      },
    };
  }

  //Create invoice and get it validated
  async convertInvoiceJSONToUBL(dto: CreateInvoiceDto): Promise<any> {
    this.loggerService.logInfo(`InvoiceService/createInvoiceAndValidateWithIrbm invoice issuing by ${dto?.companyCode}`);
    try {
      const invoice = await this.invoiceProcessor.create(dto);
      return await this.transformerService.transformToUblJson([invoice.invoice]);
    } catch (error) {
      throw new BadRequestException("Failed convert JSON to UBL JSON")
    }
  }

  async findOneByPrepaymentRefNumber(prepaymentReferenceNumber: string): Promise<InvoiceEntity> {
    const existingInvoice = await this.invoiceRepository.findOne({
      where: { prepaymentReferenceNumber },
    });
    return existingInvoice;
  }

  async createOriginalPayload(orgInvoicePayload: any, source: Source = Source.API, fileName = null): Promise<boolean> {

    if (!orgInvoicePayload || !orgInvoicePayload.eInvoiceNo || !orgInvoicePayload.eInvoiceDate || !orgInvoicePayload.companyCode) {
      return false;
    }

    const orgPayload = this.invoiceOriginalPayloadRepository.create({
      uuid: uuidv4(),
      eInvoiceNo: orgInvoicePayload.eInvoiceNo,
      originalPayload: JSON.stringify(orgInvoicePayload),
      source,
      fileName
    })
    await this.invoiceOriginalPayloadRepository.save(orgPayload)
    return true
  }

  async updateOriginalPayload(orgInvoicePayload: any) {

    return this.invoiceOriginalPayloadRepository.update(orgInvoicePayload.id, orgInvoicePayload);
  }

}
