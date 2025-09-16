import {
  BadRequestException,
  HttpException,
  Injectable,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import {
  Brackets,
  EntityManager,
  Repository,
  SelectQueryBuilder,
} from "typeorm";

import dayjs from "dayjs";
import { PaginateQuery } from "nestjs-paginate";
import { IValidationException } from "src/common/exceptions/IValidation.exception";
import { Utility } from "src/common/utils/utility";
import InvoiceTypeEntity from "src/modules/commons/sqeims-core/entities/invoiceType.entity";
import { MasterDataService } from "../../invoice/services/master-data.service";
import InvoiceEntity from "../../invoice/entities/invoice.entity";
import { ActionType } from "../constants/action-type";
import { CommTypes } from "../constants/comm-types";
import { ResType } from "../constants/res-type";
import { ValidationStatus } from "../constants/validation-status";
import AuditTrailEntity from "../entities/auditDetails.entity";
import AuditTrailMasterEntity from "../entities/auditMaster.entity";
import DepartmentEntity from "../../department/entities/department.entity";
import { CommonUtility } from "../../invoice/utils/common.utility";
import * as forge from 'node-forge';
import InvoiceOriginalPayloadEntity from "../../invoice/entities/invoice-original-payload.entity";
import { LoggerService } from "../../../../shared/services/logger.service";

@Injectable()
export class AuditTrailService {
  constructor(
    @InjectRepository(AuditTrailEntity)
    private readonly auditTrailRepository: Repository<AuditTrailEntity>, // @InjectRepository(AuditTrailEntity)
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
    @InjectRepository(InvoiceTypeEntity)
    private readonly invoiceTypeRepository: Repository<InvoiceTypeEntity>,
    @InjectRepository(InvoiceOriginalPayloadEntity)
    private readonly invoiceOriginalPayloadEntityRepository: Repository<InvoiceOriginalPayloadEntity>,
    private readonly masterDataService: MasterDataService,
    private readonly loggerService: LoggerService,
  ) { }

  async findAll(): Promise<AuditTrailEntity[]> {
    return this.auditTrailRepository.find();
  }
  async findOneByUUIDFromAuditTrailMaster(uuid): Promise<AuditTrailMasterEntity> {
    return this.auditTrailMasterRepository.findOne({ select: { eInvoiceNo: true }, where: { uuid } });
  }

  async findAllFromMaster(): Promise<AuditTrailMasterEntity[]> {
    return this.auditTrailMasterRepository.find({
      relations: { auditTrailDetails: true, department: true },
    });
  }

  async findOneBYInvoiceNoAndYear(eInvoiceNo, year): Promise<AuditTrailEntity> {
    const existingInvoice = await this.auditTrailRepository
      .createQueryBuilder("audit_trail")
      .leftJoinAndSelect("audit_trail.department", "department")
      .where("audit_trail.eInvoiceNo = :eInvoiceNo", { eInvoiceNo })
      .andWhere("YEAR(audit_trail.eInvoiceDate) = :year", { year })
      .orderBy("audit_trail.updatedAt", "DESC")
      .limit(1)
      .getOne();

    return existingInvoice;
  }

  async getInvoicesStatus(eInvoiceNoYears: string[]): Promise<Array<any>> {
    try {
      const invoiceData = await this.auditTrailMasterRepository
        .createQueryBuilder("audit_trail_master")
        .leftJoinAndSelect("audit_trail_master.invoice", "invoice")
        .leftJoinAndSelect("audit_trail_master.lastAuditTrailDetail", "lastAuditTrailDetail")
        .where(`audit_trail_master.eInvoiceNoYear IN(${eInvoiceNoYears.map(i => `\'${i}\'`).join(',')})`)
        .getMany();

      return invoiceData.map(data => {
        const qrCode = data?.invoice?.IrbmUIN && data?.invoice?.IrbmLongID ? CommonUtility.generateQrCodeLink(data?.invoice?.IrbmUIN, data?.invoice?.IrbmLongID) : '';
        const documentDigestMd = forge.md.sha256.create();
        documentDigestMd.update(qrCode, 'utf8');
        const documentDigestValue = data?.invoice?.IrbmUIN && data?.invoice?.IrbmLongID ? forge.util.encode64(documentDigestMd.digest().getBytes()) : '';
        return {
          eInvoiceNo: data?.eInvoiceNo,
          eInvoiceStatus: data?.invoice?.eInvoiceStatus ?? data?.lastAuditTrailDetail?.validationStatus,
          IrbmUIN: data?.invoice?.IrbmUIN,
          longId: data?.invoice?.IrbmLongID,
          validatedDateTime: data?.invoice?.validatedDateTime,
          qrCodeLink: qrCode,
          encodedQrCode: documentDigestValue,
          eInvoiceNumber: data?.invoice?.eInvoiceNo,
          eInvoiceDate: data?.invoice?.eInvoiceDate,
          eInvoiceTime: data?.invoice?.eInvoiceTime,
          irbmStatus: data?.invoice?.irbmStatus,
          validationError: data?.lastAuditTrailDetail?.validationError,
        }
      });
    } catch (err: any) {
      console.error(err);
      throw new BadRequestException(err.response);
    }
  }

  async findAuditTrailMasterByEInvoiceNoAndYear(
    eInvoiceNo,
    year,
  ): Promise<AuditTrailMasterEntity[]> {
    const queryBuilder: SelectQueryBuilder<AuditTrailMasterEntity> = this.auditTrailMasterRepository
      .createQueryBuilder("AuditTrailMasterEntity")
      .select("lastAuditTrailDetail.status")
      .addSelect("AuditTrailMasterEntity.eInvoiceNo")
      .addSelect("lastAuditTrailDetail.eInvoiceDate")
      .addSelect("lastAuditTrailDetail.validationStatus")
      .leftJoin("AuditTrailMasterEntity.lastAuditTrailDetail", "lastAuditTrailDetail")
      .where("AuditTrailMasterEntity.eInvoiceNo = :eInvoiceNo", {
        eInvoiceNo,
      });

    if (year) {
      queryBuilder.andWhere("YEAR(lastAuditTrailDetail.eInvoiceDate) = :year", {
        year,
      });
    }

    return queryBuilder.getMany();
  }

  async countInvoicesBySubmissionPeriod(from: Date, to: Date): Promise<number> {
    return this.auditTrailMasterRepository
      .createQueryBuilder("AuditTrailMasterEntity")
      .addSelect("lastAuditTrailDetail.validationStatus")
      .leftJoin("AuditTrailMasterEntity.lastAuditTrailDetail", "lastAuditTrailDetail")
      .where("AuditTrailMasterEntity.receivedDate BETWEEN :from AND :to", { from, to })
      .andWhere("lastAuditTrailDetail.validationStatus IN (:...statuses)", { statuses: ['validated', 'accepted'] })
      .getCount();
  }

  async findAuditLogsAuditLogMasterByInvoiceNoAndYear(
    eInvoiceNo,
    year,
  ): Promise<AuditTrailMasterEntity[]> {
    const queryBuilder: SelectQueryBuilder<AuditTrailMasterEntity> =
      this.auditTrailMasterRepository
        .createQueryBuilder("AuditTrailMasterEntity")
        .select("lastAuditTrailDetail.status")
        .addSelect("lastAuditTrailDetail.actionTime")
        .addSelect("AuditTrailMasterEntity.eInvoiceNo")
        .addSelect("lastAuditTrailDetail.eInvoiceDate")
        .addSelect("lastAuditTrailDetail.validationStatus")
        .addSelect("lastAuditTrailDetail.validationError")
        .addSelect("lastAuditTrailDetail.originalPayload")
        .leftJoin("AuditTrailMasterEntity.lastAuditTrailDetail", "lastAuditTrailDetail")
        .where("AuditTrailMasterEntity.eInvoiceNo = :eInvoiceNo", {
          eInvoiceNo,
        });

    if (year) {
      queryBuilder.andWhere("YEAR(lastAuditTrailDetail.eInvoiceDate) = :year", {
        year,
      });
    }

    return queryBuilder.getMany();
  }

  async findAuditLogsFromAuditLogDetailsBYInvoiceNoAndYear(
    eInvoiceNo,
    year,
  ): Promise<AuditTrailEntity[]> {
    const queryBuilder: SelectQueryBuilder<AuditTrailEntity> =
      this.auditTrailRepository
        .createQueryBuilder("AuditTrailEntity")
        .select("AuditTrailEntity.status")
        .addSelect("AuditTrailEntity.actionTime")
        .addSelect("AuditTrailEntity.eInvoiceNo")
        .addSelect("AuditTrailEntity.eInvoiceDate")
        .addSelect("AuditTrailEntity.validationStatus")
        .addSelect("AuditTrailEntity.validationError")
        .where("AuditTrailEntity.eInvoiceNo = :eInvoiceNo", {
          eInvoiceNo,
        });

    if (year) {
      queryBuilder.andWhere("YEAR(AuditTrailEntity.eInvoiceDate) = :year", {
        year,
      });
    }
    return queryBuilder.getMany();
  }

  async findAllBYInvoiceNoAndYear(
    eInvoiceNo,
    year,
  ): Promise<AuditTrailEntity[]> {
    const queryBuilder: SelectQueryBuilder<AuditTrailEntity> =
      this.auditTrailRepository.createQueryBuilder("AuditTrailEntity");

    queryBuilder.where("AuditTrailEntity.eInvoiceNo = :eInvoiceNo", {
      eInvoiceNo,
    });

    if (year) {
      queryBuilder.andWhere("YEAR(AuditTrailEntity.eInvoiceDate) = :year", {
        year,
      });
    }

    return queryBuilder.getMany();
  }

  async findOneBYInvoiceNo(eInvoiceNo: string): Promise<AuditTrailEntity[]> {
    return await this.auditTrailRepository
      .createQueryBuilder("audit_trail_details")
      .leftJoinAndSelect("audit_trail_details.invoice", "invoice")
      .leftJoinAndSelect("invoice.supplier", "supplier")
      .leftJoinAndSelect("invoice.buyer", "buyer")
      .leftJoinAndSelect("invoice.shippingDetails", "shippingDetails")
      .leftJoinAndSelect("invoice.invoiceDetail", "invoiceDetail")
      .where("audit_trail_details.eInvoiceNo = :eInvoiceNo", { eInvoiceNo })
      .orderBy("audit_trail_details.createdAt", "DESC")
      .getMany()
  }

  async saveAuditData(
    manager: EntityManager | any = null,
    validationStatus: ValidationStatus,
    commTypes: CommTypes,
    resType: ResType,
    reqResPayload: string,
    invoice: InvoiceEntity,
    actionType: ActionType,
    auditTrailMaster: AuditTrailMasterEntity | null = null,
    department: DepartmentEntity,
    invoiceType?: InvoiceTypeEntity,
    invoiceOriginalPayload?: number,
  ) {
    if (invoiceOriginalPayload) {
      var originalPayload = await this.invoiceOriginalPayloadEntityRepository.findOne({
        where: { id: invoiceOriginalPayload }
      })
    }
    let auditTrailEntity = {
      eInvoiceNo: invoice?.eInvoiceNo,
      eInvoiceDate: invoice?.eInvoiceDate,
      originalInvRefNo: invoice?.originaleInvoiceNo,
      commTypes,
      resType,
      reqResPayload,
      originalPayload: JSON.stringify(reqResPayload),
      validationStatus,
      invoiceType,
      invoice,
      actionType,
      department,
      invoiceOriginalPayload: originalPayload
    };
    this.loggerService.logInvoice(invoice.eInvoiceNoYear, `${invoice.eInvoiceNo}:- Invoice ${validationStatus.toUpperCase()}, reqResPayload: ${reqResPayload}`);
    if (manager != null) {
      const newCreatedAuditDetails = await manager.save(
        AuditTrailEntity,
        auditTrailEntity,
        auditTrailMaster,
      );
      auditTrailMaster = await this.saveAuditMasterData(
        invoice,
        newCreatedAuditDetails,
        department,
        manager,
        auditTrailMaster,
      );
    } else {
      // await this.auditTrailRepository.save(auditTrailEntity);

      const newCreatedAuditDetails =
        await this.auditTrailRepository.save(auditTrailEntity);
      auditTrailMaster = await this.saveAuditMasterData(
        invoice,
        newCreatedAuditDetails,
        department,
        null,
        auditTrailMaster,
      );
    }
    return auditTrailMaster;
  }

  async saveInvoiceInAuditTable(
    requestBody: any,
    originalRequestBody: any,
    contentType: string,
    department: DepartmentEntity,
    validationError?: string,
    invoiceOriginalPayload?: number,
  ) {
    let eInvoiceDate: Date;
    // Iniatially expected this if not then other will work
    let parsedDate = dayjs(
      requestBody?.eInvoiceDate,
      "DD-MM-YYYY hh:mm:ss",
    ).toDate();
    if (isNaN(parsedDate.getTime())) {
      parsedDate = dayjs(
        requestBody?.eInvoiceDate,
        "YYYY-MM-DD",
      ).toDate();
    }

    if (!isNaN(parsedDate.getTime())) {
      // If parsedDate is a valid Date object
      eInvoiceDate = parsedDate;
    } else {
      // If parsedDate is an invalid Date object or not a Date object
      eInvoiceDate = new Date();
    }
    const invoiceType = await this.invoiceTypeRepository.findOne({
      where: [{
        invoiceTypeCode: requestBody?.invoiceType
      }, {
        invoiceTypeExample: requestBody?.invoiceType
      }]
    });
    if (invoiceOriginalPayload) {
      var originalPayload = await this.invoiceOriginalPayloadEntityRepository.findOne({
        where: { id: invoiceOriginalPayload }
      })
    }
    let auditTrailEntity = {
      eInvoiceNo: requestBody?.eInvoiceNo,
      eInvoiceDate,
      originalInvRefNo: requestBody?.originalInvRefNo,
      reqResPayload: JSON.stringify(requestBody),
      originalContentType: contentType,
      originalPayload: JSON.stringify(originalRequestBody),
      resType: ResType.REQUEST,
      commTypes: CommTypes.REQ_RES_SUPPLIER_SQEIMS,
      validationStatus: ValidationStatus.RECEIVED,
      validationError,
      invoiceType,
      department,
      invoiceOriginalPayload: originalPayload
    };
    this.loggerService.logInvoice(
      `${requestBody.eInvoiceNo}-${eInvoiceDate.getFullYear()}-${requestBody.companyCode}`,
      `${requestBody.eInvoiceNo}:- Invoice ${auditTrailEntity.validationStatus.toUpperCase()}, validationError: ${validationError}`
    );
    await this.auditTrailRepository.save(auditTrailEntity);
    await this.saveFailedAuditMasterData(requestBody);

  }

  async saveFailedResponseLogInAuditTable(
    request: any,
    responseMessage?: any,
    actionType?: ActionType,
    validationErr?: any,
  ) {
    if (
      !Utility.isEInvoiceRequest(request.url, request.method) || this.isErrorInEInvoiceNo({ validationErrors: validationErr } as IValidationException)
    ) {
      return;
    }
    const requestBody = request?.body;
    const originalRequestBody = request?.rawBody || request.body;
    const contentType = request.headers["content-type"];
    let eInvoiceDate: Date;
    // Iniatially expected this if not then other will work
    let parsedDate = dayjs(
      requestBody?.eInvoiceDate,
      "DD-MM-YYYY hh:mm:ss",
    ).toDate();
    if (isNaN(parsedDate.getTime())) {
      parsedDate = dayjs(
        requestBody?.eInvoiceDate,
        "YYYY-MM-DD",
      ).toDate();
    }

    if (!isNaN(parsedDate.getTime())) {
      // If parsedDate is a valid Date object
      eInvoiceDate = parsedDate;
    } else {
      // If parsedDate is an invalid Date object or not a Date object
      eInvoiceDate = new Date();
    }

    const department = await this.masterDataService.getDepartmentBySource(requestBody?.companyCode);
    const invoiceType = await this.invoiceTypeRepository.findOne({
      where: [{
        invoiceTypeCode: requestBody?.invoiceType
      }, {
        invoiceTypeExample: requestBody?.invoiceType
      }]
    });

    let auditTrailEntityForValidationError = {
      eInvoiceNo: requestBody?.eInvoiceNo,
      eInvoiceDate,
      originalInvRefNo: requestBody?.originalInvRefNo,
      commTypes: CommTypes.REQ_RES_SQEIMS_SUPPLIER,
      resType: ResType.RESPONSE,
      reqResPayload: JSON.stringify(responseMessage),
      originalContentType: contentType,
      originalPayload: JSON.stringify(originalRequestBody),
      validationStatus: ValidationStatus.FAILED,
      validationError: JSON.stringify(validationErr),
      invoiceType,
      requestBody,
      actionType,
      department,
    };
    this.loggerService.logInvoice(
      `${requestBody.eInvoiceNo}-${eInvoiceDate.getFullYear()}-${requestBody.companyCode}`,
      `${auditTrailEntityForValidationError.eInvoiceNo}:- Invoice ${auditTrailEntityForValidationError.validationStatus.toUpperCase()}, validationError: ${auditTrailEntityForValidationError.validationError}`
    );
    await this.auditTrailRepository.save(auditTrailEntityForValidationError);

    await this.saveFailedAuditMasterData(requestBody);

  }

  async saveRejectResponseLogInAuditTable(
    invoice: any,
    validationStatus: ValidationStatus,
    responseMessage?: any,
    validationErr?: any,
    department?: any,
    auditTrailMaster?: any
  ) {
    if (
      this.isErrorInEInvoiceNo({ validationErrors: validationErr } as IValidationException)
    ) {
      return;
    }
    // const requestBody = request?.body;
    // const originalRequestBody = request?.rawBody || request.body;
    const contentType = 'application/json';

    let eInvoiceDate: Date;
    // Iniatially expected this if not then other will work
    let parsedDate = dayjs(
      invoice.eInvoiceDate,
      "DD-MM-YYYY hh:mm:ss",
    ).toDate();
    if (isNaN(parsedDate.getTime())) {
      parsedDate = dayjs(
        invoice.eInvoiceDate,
        "YYYY-MM-DD",
      ).toDate();
    }

    if (!isNaN(parsedDate.getTime())) {
      // If parsedDate is a valid Date object
      eInvoiceDate = parsedDate;
    } else {
      // If parsedDate is an invalid Date object or not a Date object
      eInvoiceDate = new Date();
    }

    // const department = await this.masterDataService.getDepartmentBySource(invoice?.companyCode);

    let auditTrailEntity = {
      eInvoiceNo: invoice?.eInvoiceNo,
      eInvoiceDate,
      originalInvRefNo: invoice?.originalInvRefNo,
      commTypes: CommTypes.REQ_RES_SQEIMS_SUPPLIER,
      resType: ResType.RESPONSE,
      reqResPayload: JSON.stringify(responseMessage),
      originalContentType: contentType,
      originalPayload: JSON.stringify(invoice),
      validationStatus: validationStatus,
      validationError: JSON.stringify(validationErr),
      invoiceType: invoice?.invoiceType,
      invoice,
      actionType: ActionType.MODIFY,
      department,
    };
    this.loggerService.logInvoice(
      invoice.eInvoiceNoYear,
      `${auditTrailEntity.eInvoiceNo}:- IRBM ${auditTrailEntity.validationStatus.toUpperCase()}, validationError: ${auditTrailEntity.validationError}`
    );

    let auditTrailEntitysave = await this.auditTrailRepository.save(auditTrailEntity);

    await this.saveAuditMasterData(invoice, auditTrailEntitysave, department, null, auditTrailMaster);

  }

  async getTotalReceivedInvoiceCount(
    startDate: Date,
    endDate: Date,
    departmentId?: number,
    adminDepartment?: any,
  ): Promise<number> {
    const query = this.auditTrailMasterRepository
      .createQueryBuilder("at2")
      .leftJoinAndSelect("at2.lastAuditTrailDetail", "auditTrailDetails")
      .leftJoinAndSelect("at2.department", "department")
      .where("auditTrailDetails.validationStatus != :status", {
        status: ValidationStatus.RECEIVED, // later it will remove and right now it for ignore for SFTP failed case
      })
    if (adminDepartment) {
      query.andWhere("department.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (startDate) {
      query.andWhere("at2.receivedDate >= :startDate", {
        startDate: dayjs(startDate).format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (endDate) {
      query.andWhere("at2.receivedDate < :endDate", {
        endDate: dayjs(endDate).add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
      });
    }

    if (departmentId) {
      query.andWhere("at2.departmentId = :departmentId", { departmentId });
    }
    // console.log(query.getQueryAndParameters())
    const result = await query.getCount();

    return result;
  }

  async getTotalValidatedInvoiceCount(
    startDate: Date,
    endDate: Date,
    departmentId?: number,
    adminDepartment?: any,
  ): Promise<number> {
    const queryValid = this.auditTrailMasterRepository
      .createQueryBuilder("at2")
      .leftJoinAndSelect("at2.lastAuditTrailDetail", "auditTrailDetails")
      .leftJoinAndSelect("at2.department", "department")
      .where("auditTrailDetails.validationStatus = :status", {
        status: ValidationStatus.VALIDATED,
      });
    if (adminDepartment) {
      queryValid.andWhere("department.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    const queryAccept = this.auditTrailMasterRepository
      .createQueryBuilder("at2")
      .leftJoinAndSelect("at2.lastAuditTrailDetail", "auditTrailDetails")
      .leftJoinAndSelect("at2.department", "department")
      .andWhere("auditTrailDetails.validationStatus = :status", {
        status: ValidationStatus.ACCEPTED,
      })
    if (adminDepartment) {
      queryAccept.andWhere("department.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    const queryCancel = this.auditTrailMasterRepository
      .createQueryBuilder("at2")
      .leftJoinAndSelect("at2.lastAuditTrailDetail", "auditTrailDetails")
      .leftJoinAndSelect("at2.department", "department")
      .andWhere("auditTrailDetails.validationStatus = :status", {
        status: ValidationStatus.CANCELLED,
      });
    if (adminDepartment) {
      queryCancel.andWhere("department.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (startDate) {
      queryValid.andWhere("at2.receivedDate >= :startDate", {
        startDate: dayjs(startDate).format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (endDate) {
      queryValid.andWhere("at2.receivedDate < :endDate", {
        endDate: dayjs(endDate).add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (departmentId) {
      queryValid.andWhere("at2.departmentId = :departmentId", { departmentId });
    }

    if (startDate) {
      queryAccept.andWhere("at2.receivedDate >= :startDate", {
        startDate: dayjs(startDate).format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (endDate) {
      queryAccept.andWhere("at2.receivedDate < :endDate", {
        endDate: dayjs(endDate).add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (departmentId) {
      queryAccept.andWhere("at2.departmentId = :departmentId", { departmentId });
    }

    if (startDate) {
      queryCancel.andWhere("at2.receivedDate >= :startDate", {
        startDate: dayjs(startDate).format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (endDate) {
      queryCancel.andWhere("at2.receivedDate < :endDate", {
        endDate: dayjs(endDate).add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
      });
    }
    if (departmentId) {
      queryCancel.andWhere("at2.departmentId = :departmentId", { departmentId });
    }


    const resultCancel = await queryCancel.getCount();
    const resultAccept = await queryAccept.getCount();
    const resultValid = await queryValid.getCount();

    const result = resultCancel + resultAccept + resultValid

    return result;
  }

  getLatestAuditLogsQuery(queryFilter: PaginateQuery, adminDepartment?: any, isSystemAdmin = false) {



    const dbQuery = this.auditTrailMasterRepository
      .createQueryBuilder("audit")
      .select("audit.id", "audit_id")
      .addSelect("audit.eInvoiceDate", "audit_eInvoiceDate")
      .addSelect("audit.eInvoiceNo", "audit_eInvoiceNo")
      .addSelect("audit.receivedDate", "audit_receivedDate")
      .addSelect("audit.uuid", "audit_uuid")
      .addSelect("invoice.id", 'invoice_id')
      .addSelect("invoice.uuid", 'invoice_uuid')
      .addSelect("invoice.invoiceDate", "invoice_invoiceDate")
      .addSelect("invoice.isSelfInvoice", 'invoice_isSelfInvoice')
      .addSelect("invoice.IrbmUIN", 'invoice_IrbmUIN')
      .addSelect("invoice.IrbmLongID", 'invoice_IrbmLongID')
      .addSelect("invoiceDetail", 'invoiceDetail')
      .addSelect("classification.classificationCode", 'classification_classificationCode')
      .addSelect("lastAuditTrailDetail.actionTime", 'lastAuditTrailDetail_actionTime')
      .addSelect("lastAuditTrailDetail.validationStatus", 'lastAuditTrailDetail_validationStatus')
      .addSelect("lastAuditTrailDetail.validationError", 'lastAuditTrailDetail_validationError')
      .addSelect("lastAuditTrailDetail.originalInvRefNo", 'lastAuditTrailDetail_originalInvRefNo')
      .addSelect("invoiceType.invoiceTypeCode", 'invoiceType_invoiceTypeCode')
      .addSelect("invoiceType.invoiceTypeExample", 'invoiceType_invoiceTypeExample')
      .addSelect("department.id", 'department_id')
      .addSelect("department.name", 'department_name')
      .addSelect("department.companyCode", 'department_companyCode')
      .leftJoin("audit.department", "department")
      .leftJoin("audit.invoice", "invoice")
      .leftJoin("audit.lastAuditTrailDetail", "lastAuditTrailDetail")
      .leftJoin("invoice.invoiceDetail", "invoiceDetail")
      .leftJoin("invoiceDetail.classification", "classification")
      .leftJoin("lastAuditTrailDetail.invoiceType", "invoiceType")
      .where("lastAuditTrailDetail.validationStatus != :status", {
        status: ValidationStatus.RECEIVED, // later it will remove and right now it for ignore for SFTP failed case
      })
      .orderBy("lastAuditTrailDetail.actionTime", "DESC");
    // console.log(queryFilter?.filter)
    if (adminDepartment) {
      dbQuery.andWhere("department.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (queryFilter?.filter?.issueDate) {
      this.filterByIssueDate(dbQuery, queryFilter);
    }
    if (queryFilter?.filter?.invoiceDate) {
      this.filterByInvoiceDate(dbQuery, queryFilter);
    }
    if (queryFilter?.filter?.eInvoiceDate) {
      this.filterByEInvoiceDate(dbQuery, queryFilter);
    }
    if (queryFilter?.filter?.eInvoiceDate && queryFilter?.filter?.issueDate) {
      this.filterByEInvoiceDate(dbQuery, queryFilter);
    }
    if (queryFilter?.filter?.eInvoiceStatus) {
      this.filterByStatus(dbQuery, queryFilter);
    }

    if (queryFilter?.filter) {
      if (queryFilter?.filter["invoiceType.invoiceTypeCode"]) {
        this.filterByType(dbQuery, queryFilter);
      }

      if (queryFilter?.filter["department.id"]) {
        this.filterByDepartment(dbQuery, queryFilter);
      }
    }

    if (queryFilter?.search) {
      this.filterByInvoiceNo(dbQuery, queryFilter);
    }

    return dbQuery;
  }

  getDatesFromFilter(query) {
    // console.log(query.filter.issueDate)
    const [startDate, endDate] = (query.filter.issueDate as string)
      .replace("$btw:", "")
      .split(",")
      .map((date) => dayjs(date));
    // console.log(startDate)
    return { startDate, endDate };
  }

  getEInvoiceDatesFromFilter(query) {
    const [startEInvoiceDate, endEInvoiceDate] = (query.filter.eInvoiceDate as string)
      .replace("$btw:", "")
      .split(",")
      .map((date) => dayjs(date));
    return { startEInvoiceDate, endEInvoiceDate };
  }

  getIssuanceDatesFromFilter(query) {
    const [startIssuanceDate, endIssuanceDate] = (query.filter.invoiceDate as string)
      .replace("$btw:", "")
      .split(",")
      .map((date) => dayjs(date));
    return { startIssuanceDate, endIssuanceDate };
  }

  private filterByIssueDate(dbQuery: any, query?: PaginateQuery) {
    // console.log(query?.filter)
    if (query?.filter?.issueDate) {
      const { startDate, endDate } = this.getDatesFromFilter(query);
      dbQuery.andWhere(
        "audit.receivedDate >= :startDate AND audit.receivedDate < :endDate",
        {
          startDate: startDate.format("YYYY-MM-DD HH:mm:ss"),
          endDate: endDate.add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
  }
  private filterByEInvoiceDate(dbQuery: any, query?: PaginateQuery) {
    if (query?.filter?.eInvoiceDate) {
      const { startEInvoiceDate, endEInvoiceDate } = this.getEInvoiceDatesFromFilter(query);
      dbQuery.andWhere(
        "audit.eInvoiceDate >= :startEInvoiceDate AND audit.eInvoiceDate < :endEInvoiceDate ",
        {
          startEInvoiceDate: startEInvoiceDate.format("YYYY-MM-DD HH:mm:ss"),
          endEInvoiceDate: endEInvoiceDate.add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
  }

  private filterByInvoiceDate(dbQuery: any, query?: PaginateQuery) {
    if (query?.filter?.invoiceDate) {
      const { startIssuanceDate, endIssuanceDate } = this.getIssuanceDatesFromFilter(query);
      dbQuery.andWhere(
        "invoice.invoiceDate >= :startIssuanceDate AND invoice.invoiceDate < :endIssuanceDate ",
        {
          startIssuanceDate: startIssuanceDate.format("YYYY-MM-DD HH:mm:ss"),
          endIssuanceDate: endIssuanceDate.add(1, "day").format("YYYY-MM-DD HH:mm:ss"),
        },
      );
      // console.log(dbQuery.getQueryAndParameters())
    }
  }

  private filterByStatus(dbQuery: SelectQueryBuilder<AuditTrailMasterEntity>, query?: PaginateQuery) {
    // console.log(query?.filter)
    if (query?.filter?.eInvoiceStatus == "validated") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "validated",
      });
    } else if (query?.filter?.eInvoiceStatus == "passed") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "passed",
      }).orWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "requested",
      })
    } else if (query?.filter?.eInvoiceStatus == "invalid") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "invalid",
      });
    } else if (query?.filter?.eInvoiceStatus == "failed") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "failed",
      });
    } else if (query?.filter?.eInvoiceStatus == "rejected") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "rejected",
      });
    } else if (query?.filter?.eInvoiceStatus == "cancelled") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "cancelled",
      });
    } else if (query?.filter?.eInvoiceStatus == "accepted") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "accepted",
      });
    } else if (query?.filter?.eInvoiceStatus == "submitted") {
      dbQuery.andWhere("(lastAuditTrailDetail.validationStatus = :status1 )", {
        status1: "submitted",
      });
    } else {
      dbQuery.andWhere("lastAuditTrailDetail.validationStatus = :status", {
        status: query?.filter?.eInvoiceStatus,
      });
    }

    // console.log(dbQuery.getQueryAndParameters());
  }

  private filterByType(dbQuery: any, query?: PaginateQuery) {
    if (query?.filter["invoiceType.invoiceTypeCode"]) {
      dbQuery.andWhere("invoiceType.invoiceTypeCode = :invoiceType", {
        invoiceType: query?.filter["invoiceType.invoiceTypeCode"],
      });
    }
  }

  private filterByDepartment(dbQuery: any, query?: PaginateQuery) {
    if (query?.filter["department.id"]) {
      dbQuery.andWhere("department.id = :department", {
        department: query?.filter["department.id"],
      });
    }
  }

  private filterByInvoiceNo(dbQuery: any, query?: PaginateQuery) {
    if (query?.search) {
      dbQuery.andWhere(
        new Brackets((innerQb) => {
          innerQb.orWhere("audit.eInvoiceNo LIKE :eInvoiceNo", {
            eInvoiceNo: `%${query?.search}%`,
          });
        }),
      );
    }
  }

  async handleValidationExceptionsExcel(
    exception: any,
    request: any
  ) {
    if (this.isErrorInEInvoiceNo(exception)) { return }
    const department = await this.masterDataService.getDepartmentBySource(request?.body?.companyCode);
    await this.saveInvoiceInAuditTable(
      request.body,
      request.rawBody || request.body,
      request.headers["content-type"],
      department,
      JSON.stringify(exception.validationErrors)
    );

    return exception;
  }

  async handleValidationExceptions(
    exception: any,
    request: any
  ) {
    if (exception instanceof IValidationException) {
      const flattenErrorMessage =
        this.getErrorMessagesWithoutProperty(exception);

      if (
        Utility.isEInvoiceRequest(request.url, request.method) &&
        !this.isErrorInEInvoiceNo(exception)
      ) {
        const department = await this.masterDataService.getDepartmentBySource(request?.body?.companyCode);
        await this.saveInvoiceInAuditTable(
          request.body,
          request.rawBody || request.body,
          request.headers["content-type"],
          department,
          JSON.stringify(exception.validationErrors),
          request?.originalInvoiceId ?? 0
        );
      }

      return new HttpException(flattenErrorMessage, exception.getStatus());
    }

    return exception;
  }


  private isErrorInEInvoiceNo(exception: IValidationException): boolean {
    return exception?.validationErrors?.some(
      (error) => error.property == "eInvoiceNo" && error.errors.length > 0,
    );
  }

  private getErrorMessagesWithoutProperty(
    exception: IValidationException,
  ): string[] {
    return exception.validationErrors.flatMap((error) => error.errors);
  }

  // audit_trail_master table service

  async saveAuditMasterData(
    invoice: InvoiceEntity,
    newlyAuditTrailDetails: AuditTrailEntity,
    department: DepartmentEntity,
    manager?: EntityManager | any,
    auditTrailMaster: AuditTrailMasterEntity | null = null,
  ) {
    let year = dayjs(invoice.eInvoiceDate).year();
    let eReceivedDate: Date;

    if (!auditTrailMaster || auditTrailMaster == null) {
      auditTrailMaster =
        await this.getExistingAuditTrailMasterInvoiceInSameYear(
          invoice.eInvoiceNo,
          year,
        );
    }
    if (newlyAuditTrailDetails?.validationStatus == ValidationStatus.RECEIVED) {
      eReceivedDate = newlyAuditTrailDetails?.actionTime;
    }
    try {
      if (auditTrailMaster != null) {
        let auditTrailMasterUpdatedEntity: any = {
          eInvoiceNo: auditTrailMaster?.eInvoiceNo,
          receivedDate: eReceivedDate,
          eInvoiceDate: auditTrailMaster?.eInvoiceDate,
          eInvoiceNoYear: `${auditTrailMaster.eInvoiceNo}-${year}-${department?.companyCode}`,
          invoice,
          department,
          lastAuditTrailDetail: newlyAuditTrailDetails,
        };

        if (manager != null) {
          await manager.update(
            AuditTrailMasterEntity,
            auditTrailMaster.id,
            auditTrailMasterUpdatedEntity,
          );

          newlyAuditTrailDetails.auditTrailMaster = auditTrailMaster;
          manager.update(
            AuditTrailEntity,
            newlyAuditTrailDetails.id,
            newlyAuditTrailDetails,
          );
        } else {
          await this.auditTrailMasterRepository.update(
            auditTrailMaster.id,
            auditTrailMasterUpdatedEntity,
          );

          newlyAuditTrailDetails.auditTrailMaster = auditTrailMaster;
          await this.auditTrailRepository.update(
            newlyAuditTrailDetails.id,
            newlyAuditTrailDetails,
          );
        }

        return auditTrailMaster;
      } else {
        let auditTrailMasterEntity: any = {
          eInvoiceNo: invoice?.eInvoiceNo,
          receivedDate: eReceivedDate,
          eInvoiceDate: invoice?.eInvoiceDate,
          eInvoiceNoYear: `${invoice.eInvoiceNo}-${year}-${department.companyCode}`,
          invoice,
          department,
          lastAuditTrailDetail: newlyAuditTrailDetails,
        };

        if (manager != null) {
          auditTrailMaster = await manager.save(
            AuditTrailMasterEntity,
            auditTrailMasterEntity,
          );
          newlyAuditTrailDetails.auditTrailMaster = auditTrailMaster;
          manager.update(
            AuditTrailEntity,
            newlyAuditTrailDetails.id,
            newlyAuditTrailDetails,
          );
        } else {
          auditTrailMaster = await this.auditTrailMasterRepository.save(
            auditTrailMasterEntity,
          );
          newlyAuditTrailDetails.auditTrailMaster = auditTrailMaster;
          await this.auditTrailRepository.update(
            newlyAuditTrailDetails.id,
            newlyAuditTrailDetails,
          );
        }

        return auditTrailMaster;
      }
    } catch (error) {
      console.log(error);
      return null;
    }
  }

  async saveFailedAuditMasterData(Response: any) {
    let eInvoiceDate: Date;
    let eReceivedDate: Date;
    let parsedDate = dayjs(
      Response?.eInvoiceDate,
      "DD-MM-YYYY hh:mm:ss",
    ).toDate();
    if (isNaN(parsedDate.getTime())) {
      parsedDate = dayjs(
        Response?.eInvoiceDate,
        "YYYY-MM-DD",
      ).toDate();
    }

    if (!isNaN(parsedDate.getTime())) {
      // If parsedDate is a valid Date object
      eInvoiceDate = parsedDate;
    } else {
      // If parsedDate is an invalid Date object or not a Date object
      eInvoiceDate = new Date();
    }

    let year = dayjs(eInvoiceDate).year();

    let lastAuditLog = await this.findOneBYInvoiceNoAndYear(
      Response?.eInvoiceNo,
      year,
    );

    let existingAuditLogs = await this.findAllBYInvoiceNoAndYear(
      Response?.eInvoiceNo,
      year,
    );

    const existingInvoice =
      await this.getExistingAuditTrailMasterInvoiceInSameYear(
        Response.eInvoiceNo,
        year,
      );
    if (lastAuditLog?.validationStatus == ValidationStatus.RECEIVED) {
      eReceivedDate = lastAuditLog?.actionTime;
    }
    let auditTrailMasterEntity = {
      eInvoiceNo: Response?.eInvoiceNo,
      eInvoiceDate,
      receivedDate: eReceivedDate,
      eInvoiceNoYear: `${Response.eInvoiceNo}-${year}-${Response?.companyCode}`,
      lastAuditTrailDetail: lastAuditLog,
      department: lastAuditLog?.department,
    };

    try {
      if (existingInvoice != null) {
        auditTrailMasterEntity["auditTrailDetails"] = [
          ...existingAuditLogs,
          lastAuditLog,
        ];

        await this.auditTrailMasterRepository.save({
          id: existingInvoice.id,
          ...auditTrailMasterEntity,
        });
      } else {
        auditTrailMasterEntity["auditTrailDetails"] = [lastAuditLog];
        await this.auditTrailMasterRepository.save(auditTrailMasterEntity);
      }
    } catch (error) {
      console.log(error);
    }
  }

  async getExistingAuditTrailMasterInvoiceInSameYear(
    eInvoiceNo: string,
    year: number,
  ): Promise<AuditTrailMasterEntity> {
    const existingAuditTrailMaster = await this.auditTrailMasterRepository
      .createQueryBuilder("audit_trail_master")
      .where("audit_trail_master.eInvoiceNo = :eInvoiceNo", { eInvoiceNo })
      .andWhere("YEAR(audit_trail_master.eInvoiceDate) = :year", { year })
      .orderBy("audit_trail_master.updatedAt", "DESC")
      .limit(1)
      .getOne();

    return existingAuditTrailMaster;
  }

  async getInvalidInvoiceDataByEInvoiceNo(eInvoiceNo: string) {
    const audit_data = await this.auditTrailMasterRepository.findOne({
      where: { eInvoiceNo },
      relations: {
        lastAuditTrailDetail: true
      }
    })

    if (audit_data) {
      return audit_data.lastAuditTrailDetail
    }
  }
}
