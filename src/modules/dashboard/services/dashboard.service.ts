import { Injectable, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import dayjs from "dayjs";
import { PaginateQuery } from "nestjs-paginate";
import { PermissionService } from "src/modules/role/services/permission.service";
import { InvoiceTypeService } from "src/modules/commons/sqeims-core/services/invoice-type.service";
import AuditTrailMasterEntity from "src/modules/commons/audit/entities/auditMaster.entity";
import { ValidationStatus } from "src/modules/commons/audit/constants/validation-status";

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(AuditTrailMasterEntity)
    private readonly auditTrailMasterRepository: Repository<AuditTrailMasterEntity>,
    private readonly invoiceTypeService: InvoiceTypeService,
    private readonly permissionService: PermissionService,
  ) { }

  async perfIRBMinvoiceTotalSentStackChart(
    query: PaginateQuery,
    user: any,
  ): Promise<any> {
    let adminDepartment: any
    const { eInvoiceStartDate, eInvoiceEndDate } = this.getEInvoiceDatesFromFilter(query);
    const { receivedStartDate, receivedEndDate } = this.getReceivedDatesFromFilter(query);
    const { issuanceStartDate, issuanceEndDate } = this.getIssuanceDatesFromFilter(query);

    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }

    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      console.log("enter")
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged-in user is not associated with any department.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }
    // else {
    //   if (query?.filter?.["department.id"]) {
    //     query.filter["department"] = query?.filter?.["department.id"];
    //   }
    // }

    const qBWithNotFailed = this.auditTrailMasterRepository
      .createQueryBuilder("auditTrailMaster")
      .select("Count(auditTrailMaster.id)", "countMaster")
      .addSelect("auditTrailDetails.validationStatus", "validationStatus")
      .addSelect("auditTrailDetails.invoiceType", "invoiceType")
      .leftJoin("auditTrailMaster.lastAuditTrailDetail", "auditTrailDetails")
      .leftJoin("auditTrailMaster.invoice", "invoice")
      .leftJoin("auditTrailDetails.invoiceType", "invoiceType");
    if (adminDepartment) {
      qBWithNotFailed.leftJoin("auditTrailMaster.department", "dept").andWhere("dept.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (query?.filter["department.id"]) {
      qBWithNotFailed.leftJoin("auditTrailMaster.department", "depart").andWhere("depart.id = :deptId", {
        deptId: query?.filter["department.id"],
      });
    }
    if (query?.filter?.receivedDate) {
      qBWithNotFailed.andWhere(
        "auditTrailMaster.receivedDate >= :receivedStartDate and auditTrailMaster.receivedDate <= :receivedEndDate",
        {
          receivedStartDate: receivedStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          receivedEndDate: receivedEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    if (query?.filter?.eInvoiceDate) {
      qBWithNotFailed.andWhere(
        "auditTrailMaster.eInvoiceDate >= :eInvoiceStartDate and auditTrailMaster.eInvoiceDate <= :eInvoiceEndDate",
        {
          eInvoiceStartDate: eInvoiceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          eInvoiceEndDate: eInvoiceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
    if (query?.filter?.issuanceDate) {
      qBWithNotFailed.andWhere(
        "invoice.invoiceDate >= :issuanceStartDate and invoice.invoiceDate <= :issuanceEndDate",
        {
          issuanceStartDate: issuanceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          issuanceEndDate: issuanceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }


    const queryBuilderWithNotFailed = await qBWithNotFailed
      .groupBy("auditTrailDetails.invoiceType")
      .addGroupBy("auditTrailDetails.validationStatus")
      .having("auditTrailDetails.validationStatus != :status", {
        status: "failed",
      })
      .andHaving("auditTrailDetails.invoiceType IS NOT NULL")
      .getRawMany();

    const finalResult: any[] = [];
    const receivedRejectedResult: any[] = [];
    const receivedSubmittedResult: any[] = [];
    const receivedInvalidResult: any[] = [];
    const receivedvalidResult: any[] = [];
    const receivedCancelledResult: any[] = [];
    const receivedAcceptedResult: any[] = [];

    const invoiceType = await this.invoiceTypeService.getAllInvoiceTypeEntity();

    const rejectedPassedCasesIds = queryBuilderWithNotFailed.filter(
      (pc) => { if (pc.validationStatus == ValidationStatus.REJECTED) return pc.invoiceType },
    );
    const submittedPassedCasesIds = queryBuilderWithNotFailed.filter(
      (pc) => { if (pc.validationStatus == ValidationStatus.SUBMITTED) return pc.invoiceType },
    );
    const invalidPassedCasesIds = queryBuilderWithNotFailed.filter(
      (pc) => { if (pc.validationStatus == ValidationStatus.INVALID) return pc.invoiceType },
    );
    const validatedPassedCasesIds = queryBuilderWithNotFailed.filter(
      (pc) => { if (pc.validationStatus == ValidationStatus.VALIDATED) return pc.invoiceType },
    );
    const cancelledPassedCasesIds = queryBuilderWithNotFailed.filter(
      (pc) => { if (pc.validationStatus == ValidationStatus.CANCELLED) return pc.invoiceType },
    );
    const acceptedPassedCasesIds = queryBuilderWithNotFailed.filter(
      (pc) => { if (pc.validationStatus == ValidationStatus.ACCEPTED) return pc.invoiceType },
    );

    // console.log(queryBuilderWithNotFailed)

    invoiceType.forEach((it) => {
      if (!rejectedPassedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "rejected",
          countMaster: 0,
          invoiceType: it.id,
        });
      }
    });
    invoiceType.forEach((it) => {
      if (!submittedPassedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "submitted",
          countMaster: 0,
          invoiceType: it.id,
        });
      }
    });
    invoiceType.forEach((it) => {
      // console.log(invalidPassedCasesIds)
      if (!invalidPassedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "invalid",
          countMaster: 0,
          invoiceType: it.id,
        });
      }
    });
    invoiceType.forEach((it) => {
      if (!validatedPassedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "validated",
          countMaster: 0,
          invoiceType: it.id,
        });
      }
    });
    invoiceType.forEach((it) => {
      if (!cancelledPassedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "cancelled",
          countMaster: 0,
          invoiceType: it.id,
        });
      }
    });
    invoiceType.forEach((it) => {
      if (!acceptedPassedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "accepted",
          countMaster: 0,
          invoiceType: it.id,
        });
      }
    });

    queryBuilderWithNotFailed.length > 0 &&
      queryBuilderWithNotFailed.map((result) => {
        if (result.validationStatus === ValidationStatus.REJECTED) {
          const receivedResult = this.getInvStackPassedArray(
            result,
            invoiceType,
          );
          receivedRejectedResult.push(receivedResult);
        }
      });


    receivedRejectedResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getIRBMStackRejectedResult(index + 1, result[0]);

      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    queryBuilderWithNotFailed.length > 0 &&
      queryBuilderWithNotFailed.map((result) => {
        if (result.validationStatus === ValidationStatus.SUBMITTED) {
          const receivedResult = this.getInvStackPassedArray(
            result,
            invoiceType,
          );
          receivedSubmittedResult.push(receivedResult);
        }
      });
    receivedSubmittedResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getIRBMStackSubmittedResult(
        index + 1,
        result[0],
      );

      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });
    queryBuilderWithNotFailed.map((result) => {
      if (result.validationStatus === ValidationStatus.INVALID) {
        const receivedResult = this.getInvStackPassedArray(result, invoiceType);
        receivedInvalidResult.push(receivedResult);
      }
    });
    receivedInvalidResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      // console.log(result)
      const receivedResult = this.getIRBMStackInvalidResult(index + 1, result[0]);

      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    queryBuilderWithNotFailed.length > 0 &&
      queryBuilderWithNotFailed.map((result) => {
        if (result.validationStatus === ValidationStatus.VALIDATED) {
          const receivedResult = this.getInvStackPassedArray(
            result,
            invoiceType,
          );
          receivedvalidResult.push(receivedResult);
        }
      });
    receivedvalidResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getIRBMStackValidatedResult(
        index + 1,
        result[0],
      );

      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    queryBuilderWithNotFailed.length > 0 &&
      queryBuilderWithNotFailed.map((result) => {
        if (result.validationStatus === ValidationStatus.CANCELLED) {
          const receivedResult = this.getInvStackPassedArray(
            result,
            invoiceType,
          );
          receivedCancelledResult.push(receivedResult);
        }
      });

    receivedCancelledResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getIRBMStackCancelledResult(
        index + 1,
        result[0],
      );
      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    queryBuilderWithNotFailed.length > 0 &&
      queryBuilderWithNotFailed.map((result) => {
        if (result.validationStatus === ValidationStatus.ACCEPTED) {
          const receivedResult = this.getInvStackPassedArray(
            result,
            invoiceType,
          );
          receivedAcceptedResult.push(receivedResult);
        }
      });

    receivedAcceptedResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getIRBMStackAcceptedResult(index + 1, result[0]);

      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    return finalResult;
  }

  async perfIRBMinvoiceTotalSentPiChart(
    query: PaginateQuery,
    user: any,
  ): Promise<any> {
    let adminDepartment: any;
    const { eInvoiceStartDate, eInvoiceEndDate } = this.getEInvoiceDatesFromFilter(query);
    const { receivedStartDate, receivedEndDate } = this.getReceivedDatesFromFilter(query);
    const { issuanceStartDate, issuanceEndDate } = this.getIssuanceDatesFromFilter(query);


    // const receivedStartDate = receivedStartDate.format("YYYY-MM-DD HH:mm:ss");
    // const receivedEndDate = receivedEndDate
    //   .add(1, "day")
    //   .format("YYYY-MM-DD HH:mm:ss");

    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }

    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged in user is not associated with any entity.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }

    const qB = this.auditTrailMasterRepository
      .createQueryBuilder("auditTrailMaster")
      .select("Count(auditTrailMaster.id)", "countMaster")
      .addSelect("auditTrailDetails.validationStatus", "validationStatus")
      .leftJoin("auditTrailMaster.invoice", "invoice")
      .leftJoin("auditTrailMaster.lastAuditTrailDetail", "auditTrailDetails");
    if (adminDepartment) {
      qB.leftJoin("auditTrailMaster.department", "dept").andWhere("dept.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (query?.filter["department.id"]) {
      qB.leftJoin("auditTrailMaster.department", "depart")
        .andWhere("depart.id = :deptId", {
          deptId: query?.filter["department.id"],
        });
    }

    console.log("enter");
    console.log({ adminDepartment });
    console.log(query.filter)
    if (query?.filter?.receivedDate) {
      qB.andWhere(
        "auditTrailMaster.receivedDate >= :receivedStartDate and auditTrailMaster.receivedDate <= :receivedEndDate",
        {
          receivedStartDate: receivedStartDate.format("YYYY-MM-DD HH:mm:ss"),
          receivedEndDate: receivedEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    if (query?.filter?.eInvoiceDate) {
      qB.andWhere(
        "auditTrailMaster.eInvoiceDate >= :eInvoiceStartDate and auditTrailMaster.eInvoiceDate <= :eInvoiceEndDate",
        {
          eInvoiceStartDate: eInvoiceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          eInvoiceEndDate: eInvoiceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
    if (query?.filter?.issuanceDate) {
      qB.andWhere(
        "invoice.invoiceDate >= :issuanceStartDate and invoice.invoiceDate <= :issuanceEndDate",
        {
          issuanceStartDate: issuanceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          issuanceEndDate: issuanceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    const queryBuilder = await qB
      .groupBy("auditTrailDetails.validationStatus")
      .getRawMany();

    console.log(qB
      .groupBy("auditTrailDetails.validationStatus")
      .getQueryAndParameters(), 'sqlquery')

    let notFailedResult = queryBuilder.filter(
      (result) => result.validationStatus !== "failed",
    );

    const finalResult: any[] = [];

    notFailedResult.map((res) => {
      if (res.validationStatus == ValidationStatus.REJECTED) {
        finalResult.push({
          invstatus: "Rejected",
          value: res?.countMaster ? res?.countMaster : 0,
        });
      }
    });
    notFailedResult.map((res) => {
      if (res.validationStatus == ValidationStatus.SUBMITTED) {
        finalResult.push({
          invstatus: "Submitted",
          value: res?.countMaster ? res?.countMaster : 0,
        });
      }
    });
    notFailedResult.map((res) => {
      if (res.validationStatus == ValidationStatus.INVALID) {
        finalResult.push({
          invstatus: "Invalid",
          value: res?.countMaster ? res?.countMaster : 0,
        });
      }
    });
    notFailedResult.map((res) => {
      if (res.validationStatus == ValidationStatus.VALIDATED) {
        finalResult.push({
          invstatus: "Validated",
          value: res?.countMaster ? res?.countMaster : 0,
        });
      }
    });
    notFailedResult.map((res) => {
      if (res.validationStatus == ValidationStatus.CANCELLED) {
        finalResult.push({
          invstatus: "Cancelled",
          value: res?.countMaster ? res?.countMaster : 0,
        });
      }
    });
    notFailedResult.map((res) => {
      if (res.validationStatus == ValidationStatus.ACCEPTED) {
        finalResult.push({
          invstatus: "Accepted",
          value: res?.countMaster ? res?.countMaster : 0,
        });
      }
    });

    return finalResult;
  }

  async perfInvoiceTotalRecStackChart(
    query: PaginateQuery,
    user: any,
  ): Promise<any> {
    let adminDepartment: any
    // const { startDate, endDate } = this.getDatesFromFilter(query);

    const { eInvoiceStartDate, eInvoiceEndDate } = this.getEInvoiceDatesFromFilter(query);
    const { receivedStartDate, receivedEndDate } = this.getReceivedDatesFromFilter(query);
    const { issuanceStartDate, issuanceEndDate } = this.getIssuanceDatesFromFilter(query);

    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }

    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      console.log("enter")
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged in user is not associated with any entity.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }
    // else {
    //   if (query?.filter?.["department.id"]) {
    //     query.filter["department"] = query?.filter?.["department.id"];
    //   }
    // }

    const qB = this.auditTrailMasterRepository
      .createQueryBuilder("auditTrailMaster")
      .select("Count(auditTrailMaster.id)", "countMaster")
      .addSelect("lastAuditTrailDetails.validationStatus", "validationStatus")
      .addSelect("lastAuditTrailDetails.invoiceType", "invoiceType")
      .leftJoin(
        "auditTrailMaster.lastAuditTrailDetail",
        "lastAuditTrailDetails",
      )
      .leftJoin("auditTrailMaster.invoice", "invoice")
      .leftJoin("lastAuditTrailDetails.invoiceType", "invoiceType");
    if (adminDepartment) {
      qB.leftJoin("auditTrailMaster.department", "dept").andWhere("dept.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (query?.filter["department.id"]) {
      qB.leftJoin("auditTrailMaster.department", "depart")
        .andWhere("depart.id = :deptId", {
          deptId: query?.filter["department.id"],
        });
    }

    if (query?.filter?.receivedDate) {
      qB.andWhere(
        "auditTrailMaster.receivedDate >= :receivedStartDate and auditTrailMaster.receivedDate <= :receivedEndDate",
        {
          receivedStartDate: receivedStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          receivedEndDate: receivedEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    if (query?.filter?.eInvoiceDate) {
      qB.andWhere(
        "auditTrailMaster.eInvoiceDate >= :eInvoiceStartDate and auditTrailMaster.eInvoiceDate <= :eInvoiceEndDate",
        {
          eInvoiceStartDate: eInvoiceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          eInvoiceEndDate: eInvoiceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
    if (query?.filter?.issuanceDate) {
      qB.andWhere(
        "invoice.invoiceDate >= :issuanceStartDate and invoice.invoiceDate <= :issuanceEndDate",
        {
          issuanceStartDate: issuanceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          issuanceEndDate: issuanceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }


    const queryBuilderWithNotFailed = await qB
      .groupBy("lastAuditTrailDetails.invoiceType")
      .addGroupBy("lastAuditTrailDetails.validationStatus")
      .having("lastAuditTrailDetails.validationStatus IN (:...statuses)", {
        statuses: [
          "passed",
          "requested",
          "invalid",
          "accepted",
          "submitted",
          "validated",
          "rejected",
          "cancelled",
        ],
      })
      // .having("lastAuditTrailDetails.validationStatus = :status", {
      //   status: "passed",
      // })
      // .orHaving("lastAuditTrailDetails.validationStatus = :status", {
      //   status: "requested",
      // })
      .getRawMany();

    const qBForError = this.auditTrailMasterRepository
      .createQueryBuilder("auditTrailMaster")
      .select("Count(auditTrailMaster.id)", "countMaster")
      .addSelect("lastAuditTrailDetails.validationStatus", "validationStatus")
      .addSelect("lastAuditTrailDetails.invoiceType", "invoiceType")
      .leftJoin(
        "auditTrailMaster.lastAuditTrailDetail",
        "lastAuditTrailDetails",
      )
      .leftJoin("auditTrailMaster.invoice", "invoice")
      .leftJoin("lastAuditTrailDetails.invoiceType", "invoiceType")
      .where("lastAuditTrailDetails.validationStatus = :status", { status: "failed" });
    if (adminDepartment) {
      qBForError.leftJoin("auditTrailMaster.department", "dept").andWhere("dept.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }
    if (query?.filter["department.id"]) {
      qBForError.leftJoin("auditTrailMaster.department", "depart").andWhere("depart.id = :deptId", {
        deptId: query?.filter["department.id"],
      });
    }

    if (query?.filter?.receivedDate) {
      qBForError.andWhere(
        "auditTrailMaster.receivedDate >= :receivedStartDate and auditTrailMaster.receivedDate <= :receivedEndDate",
        {
          receivedStartDate: receivedStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          receivedEndDate: receivedEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    if (query?.filter?.eInvoiceDate) {
      console.log(eInvoiceStartDate.format("YYYY-MM-DD HH:mm:ss")),
        qBForError.andWhere(
          "auditTrailMaster.eInvoiceDate >= :eInvoiceStartDate and auditTrailMaster.eInvoiceDate <= :eInvoiceEndDate",
          {
            eInvoiceStartDate: eInvoiceStartDate
              .format("YYYY-MM-DD HH:mm:ss"),
            eInvoiceEndDate: eInvoiceEndDate
              .add(1, "day")
              .format("YYYY-MM-DD HH:mm:ss"),
          },
        );
    }
    if (query?.filter?.issuanceDate) {
      qBForError.andWhere(
        "invoice.invoiceDate >= :issuanceStartDate and invoice.invoiceDate <= :issuanceEndDate",
        {
          issuanceStartDate: issuanceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          issuanceEndDate: issuanceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    const queryBuilderOnlyFailed = await qBForError
      .groupBy("lastAuditTrailDetails.invoiceType")
      .addGroupBy("lastAuditTrailDetails.validationStatus")
      // .having("lastAuditTrailDetails.validationStatus = :status", {
      //   status: "failed",
      // })
      .getRawMany();

    let finalResult: any[] = [];
    let receivedPassedResult: any[] = [];
    let receivedFailedResult: any[] = [];

    let invoiceType: any[] = await this.invoiceTypeService.getAllInvoiceTypeEntity();
    const failedCasesIds = queryBuilderOnlyFailed.map((fc) => fc.invoiceType);
    const passedCasesIds = queryBuilderWithNotFailed.map(
      (pc) => pc.invoiceType,
    );

    invoiceType.push({
      id: 23,
      invoiceTypeCode: "00",
      invoiceTypeExample: 'Not Found',
    })
    invoiceType.forEach((it: any) => {
      if (!failedCasesIds.includes(it.id)) {
        queryBuilderOnlyFailed.push({
          validationStatus: "failed",
          countMaster: "0",
          invoiceType: it.id,
        });
      }
      if (!passedCasesIds.includes(it.id)) {
        queryBuilderWithNotFailed.push({
          validationStatus: "passed",
          countMaster: "0",
          invoiceType: it.id,
        });
      }
    });

    queryBuilderOnlyFailed.forEach((result) => {
      if (result.validationStatus === ValidationStatus.FAILED) {
        const receivedResult = this.getInvStackPassedArray(result, invoiceType);
        receivedFailedResult.push(receivedResult);
      }
    });

    receivedFailedResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getInvStackFailedResult(index + 1, result[0]);
      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    queryBuilderWithNotFailed.map((result) => {
      if (result.validationStatus === ValidationStatus.PASSED ||
        result.validationStatus === ValidationStatus.REQUESTED ||
        result.validationStatus === ValidationStatus.ACCEPTED ||
        result.validationStatus === ValidationStatus.SUBMITTED ||
        result.validationStatus === ValidationStatus.VALIDATED ||
        result.validationStatus === ValidationStatus.REJECTED ||
        result.validationStatus === ValidationStatus.INVALID ||
        result.validationStatus === ValidationStatus.CANCELLED
      ) {
        const receivedResult = this.getInvStackPassedArray(result, invoiceType);
        receivedPassedResult.push(receivedResult);
      }
    });

    receivedPassedResult.sort((a, b) => a[0].id - b[0].id).map((result, index) => {
      const receivedResult = this.getInvStackPassedResult(index + 1, result[0]);
      if (receivedResult != null) {
        finalResult.push(receivedResult);
      }
    });

    return finalResult;
  }

  async perfInvoiceTotalRecPiChart(
    query: PaginateQuery,
    user: any,
  ): Promise<any> {
    let adminDepartment: any
    const { eInvoiceStartDate, eInvoiceEndDate } = this.getEInvoiceDatesFromFilter(query);
    const { receivedStartDate, receivedEndDate } = this.getReceivedDatesFromFilter(query);
    const { issuanceStartDate, issuanceEndDate } = this.getIssuanceDatesFromFilter(query);

    let finalResult: any[] = [];

    const permissions = user.roles_obj.reduce((permissions, role) => {
      return permissions.concat(role.permissions);
    }, []);

    if (!query.filter) {
      query.filter = {};
    }

    if (!await this.permissionService.isSuperAdmin(permissions) && !await this.permissionService.isSystemAdmin(permissions)) {
      if (user?.departments?.length <= 0) {
        throw new BadRequestException(
          `This logged in user is not associated with any entity.`,
        );
      }
      adminDepartment = user?.departments?.map(dept => { return dept.id });
    }

    const qb = this.auditTrailMasterRepository
      .createQueryBuilder("auditTrailMaster")
      .select("Count(auditTrailMaster.id)", "countMaster")
      .addSelect("auditTrailDetails.validationStatus", "validationStatus")
      .leftJoin("auditTrailMaster.invoice", "invoice")
      .leftJoin("auditTrailMaster.lastAuditTrailDetail", "auditTrailDetails");

    if (adminDepartment) {
      qb
        .leftJoin("auditTrailMaster.department", "dept").andWhere("dept.id IN (:...departmentIds)", { departmentIds: adminDepartment });
    }

    if (query?.filter["department.id"]) {
      qb
        .leftJoin("auditTrailMaster.department", "depart").andWhere("depart.id =:deptId", {
          deptId: query?.filter["department.id"],
        })
    }
    console.log(query.filter)
    if (query?.filter?.receivedDate) {
      qb.andWhere(
        "auditTrailMaster.receivedDate >= :receivedStartDate and auditTrailMaster.receivedDate <= :receivedEndDate",
        {
          receivedStartDate: receivedStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          receivedEndDate: receivedEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
    if (query?.filter?.eInvoiceDate) {
      qb.andWhere(
        "auditTrailMaster.eInvoiceDate >= :eInvoiceStartDate and auditTrailMaster.eInvoiceDate <= :eInvoiceEndDate",
        {
          eInvoiceStartDate: eInvoiceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          eInvoiceEndDate: eInvoiceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }
    if (query?.filter?.issuanceDate) {
      qb.andWhere(
        "invoice.invoiceDate >= :issuanceStartDate and invoice.invoiceDate <= :issuanceEndDate",
        {
          issuanceStartDate: issuanceStartDate
            .format("YYYY-MM-DD HH:mm:ss"),
          issuanceEndDate: issuanceEndDate
            .add(1, "day")
            .format("YYYY-MM-DD HH:mm:ss"),
        },
      );
    }

    const queryBuilder = await qb
      .groupBy("auditTrailDetails.validationStatus")
      .getRawMany();
    // const queryBuilderSql = await qb
    //   .groupBy("auditTrailDetails.validationStatus")
    //   .getQueryAndParameters();
    // console.log({ queryBuilderSql })

    let failedResult = 0;
    let passedResult = 0;
    // queryBuilder.map((result) => {
    //   if (result.validationStatus === ValidationStatus.FAILED) {
    //     failedResult += Number(result.countMaster);
    //   } else if (result.validationStatus === ValidationStatus.PASSED) {
    //     passedResult += Number(result.countMaster);
    //   }

    // });
    // queryBuilder.length > 0 &&
    //   queryBuilder.map((result) => {
    //     if (result.validationStatus === ValidationStatus.FAILED) {
    //       failedResult = Number(result.countMaster);
    //     }
    //     return failedResult;
    //   });
    // queryBuilder.length > 0 &&
    //   queryBuilder.map((result) => {
    //     if (result.validationStatus === ValidationStatus.PASSED ||
    //       result.validationStatus === ValidationStatus.REQUESTED ||
    //       result.validationStatus === ValidationStatus.ACCEPTED ||
    //       result.validationStatus === ValidationStatus.SUBMITTED ||
    //       result.validationStatus === ValidationStatus.VALIDATED ||
    //       result.validationStatus == ValidationStatus.REJECTED ||
    //       result.validationStatus == ValidationStatus.INVALID ||
    //       result.validationStatus == ValidationStatus.CANCELLED) {
    //       passedResult = Number(result.countMaster);
    //     }
    //     return passedResult;
    //   });

      queryBuilder.map((result) => {
        if (result.validationStatus === ValidationStatus.FAILED) {
          failedResult += Number(result.countMaster);
        } else if (result.validationStatus === ValidationStatus.PASSED ||
            result.validationStatus === ValidationStatus.REQUESTED ||
            result.validationStatus === ValidationStatus.ACCEPTED ||
            result.validationStatus === ValidationStatus.SUBMITTED ||
            result.validationStatus === ValidationStatus.VALIDATED||
            result.validationStatus == ValidationStatus.REJECTED||
            result.validationStatus == ValidationStatus.INVALID||
            result.validationStatus == ValidationStatus.CANCELLED)
        {
            passedResult += Number(result.countMaster);
          }
         
      });

    if (failedResult >= 0) {
      let finalFailedResult = this.getInvPiFailedResult(failedResult);
      finalResult.push(finalFailedResult);
    }

    if (passedResult >= 0) {
      let finalPassedResult = this.getInvPiPassedResult(passedResult);
      finalResult.push(finalPassedResult);
    }
    return finalResult;
  }

  getEInvoiceDatesFromFilter(query) {
    let eInvoiceStartDate: dayjs.Dayjs;
    let eInvoiceEndDate: dayjs.Dayjs;
    let date = new Date();

    eInvoiceStartDate = dayjs(new Date(date.getFullYear(), date.getMonth(), 1));
    eInvoiceEndDate = dayjs(date);

    if (query?.filter?.eInvoiceDate) {
      [eInvoiceStartDate, eInvoiceEndDate] = (query?.filter?.eInvoiceDate as string)
        .replace("$btw:", "")
        .split(",")
        .map((date) => dayjs(date));
    }

    return { eInvoiceStartDate, eInvoiceEndDate };
  }
  getReceivedDatesFromFilter(query) {
    let receivedStartDate: dayjs.Dayjs;
    let receivedEndDate: dayjs.Dayjs;
    let date = new Date();

    receivedStartDate = dayjs(new Date(date.getFullYear(), date.getMonth(), 1));
    receivedEndDate = dayjs(date);

    if (query?.filter?.receivedDate) {
      [receivedStartDate, receivedEndDate] = (query.filter.receivedDate as string)
        .replace("$btw:", "")
        .split(",")
        .map((date) => dayjs(date));
    }

    return { receivedStartDate, receivedEndDate };
  }
  getIssuanceDatesFromFilter(query) {
    let issuanceStartDate: dayjs.Dayjs;
    let issuanceEndDate: dayjs.Dayjs;
    let date = new Date();

    issuanceStartDate = dayjs(new Date(date.getFullYear(), date.getMonth(), 1));
    issuanceEndDate = dayjs(date);

    if (query?.filter?.issuanceDate) {
      [issuanceStartDate, issuanceEndDate] = (query.filter.issuanceDate as string)
        .replace("$btw:", "")
        .split(",")
        .map((date) => dayjs(date));
    }

    return { issuanceStartDate, issuanceEndDate };
  }

  getStatusMessage(validationStatus: ValidationStatus): string {
    switch (validationStatus) {
      case ValidationStatus.VALIDATED:
        return "Validated";
      case ValidationStatus.INVALID:
        return "Invalid";
      case ValidationStatus.SUBMITTED:
        return "Submitted";
      case ValidationStatus.CANCELLED:
        return "Cancelled";
      case ValidationStatus.ACCEPTED:
        return "Accepted";
      default:
        return "Rejected";
    }
  }

  getInvoiceTypeMessage(invoiceType: number): string {
    switch (invoiceType) {
      case 2:
        return "Credit Note";
      case 3:
        return "Debit Note";
      case 4:
        return "Refund Note";
      default:
        return "Invoice";
    }
  }

  getInvStackPassedArray(result: any, invType: any) {
    let invoiceTypeValue = 0;
    let invResult = [];
    let invElement = {}

    invType.forEach((element) => {
      if (result.invoiceType == element.id) {
        invElement = {
          id: element.id,
          invoiceType: element.invoiceTypeCode,
          invoiceTypeValue: Number(result.countMaster ?? invoiceTypeValue),
        }
        invResult.push(invElement)
      }
    });
    if (result.invoiceType == null) {
      invElement = {
        id: 23,
        invoiceType: '00',
        invoiceTypeValue: Number(result.countMaster ?? invoiceTypeValue),
      }
      invResult.push(invElement)
    }
    return invResult;
  }

  getInvPiPassedResult(result: any) {
    return {
      invstatus: "Passed",
      value: result.toString(),
    };
  }

  getInvPiFailedResult(result: any) {
    return {
      invstatus: "Failed",
      value: result.toString(),
    };
  }

  getInvStackPassedResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        status: "Passed",
        type: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        status: "Passed",
        type: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        status: "Passed",
        type: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        status: "Passed",
        type: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        status: "Passed",
        type: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        status: "Passed",
        type: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        status: "Passed",
        type: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        status: "Passed",
        type: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }

  getInvStackFailedResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        status: "Failed",
        type: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        status: "Failed",
        type: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        status: "Failed",
        type: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        status: "Failed",
        type: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        status: "Failed",
        type: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        status: "Failed",
        type: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        status: "Failed",
        type: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        status: "Failed",
        type: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '00') {
      return {
        status: "Failed",
        type: "Not Found",
        value: result.invoiceTypeValue,
      };
    }
  }

  getIRBMStackRejectedResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        invstatus: "Rejected",
        invtype: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        invstatus: "Rejected",
        invtype: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        invstatus: "Rejected",
        invtype: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        invstatus: "Rejected",
        invtype: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        invstatus: "Rejected",
        invtype: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        invstatus: "Rejected",
        invtype: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        invstatus: "Rejected",
        invtype: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        invstatus: "Rejected",
        invtype: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }

  getIRBMStackSubmittedResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        invstatus: "Submitted",
        invtype: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        invstatus: "Submitted",
        invtype: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        invstatus: "Submitted",
        invtype: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        invstatus: "Submitted",
        invtype: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        invstatus: "Submitted",
        invtype: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        invstatus: "Submitted",
        invtype: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        invstatus: "Submitted",
        invtype: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        invstatus: "Submitted",
        invtype: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }

  getIRBMStackInvalidResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        invstatus: "Invalid",
        invtype: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        invstatus: "Invalid",
        invtype: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        invstatus: "Invalid",
        invtype: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        invstatus: "Invalid",
        invtype: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        invstatus: "Invalid",
        invtype: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        invstatus: "Invalid",
        invtype: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        invstatus: "Invalid",
        invtype: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        invstatus: "Invalid",
        invtype: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }

  getIRBMStackValidatedResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        invstatus: "Validated",
        invtype: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        invstatus: "Validated",
        invtype: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        invstatus: "Validated",
        invtype: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        invstatus: "Validated",
        invtype: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        invstatus: "Validated",
        invtype: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        invstatus: "Validated",
        invtype: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        invstatus: "Validated",
        invtype: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        invstatus: "Validated",
        invtype: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }

  getIRBMStackCancelledResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        invstatus: "Cancelled",
        invtype: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        invstatus: "Cancelled",
        invtype: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        invstatus: "Cancelled",
        invtype: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        invstatus: "Cancelled",
        invtype: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        invstatus: "Cancelled",
        invtype: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        invstatus: "Cancelled",
        invtype: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        invstatus: "Cancelled",
        invtype: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        invstatus: "Cancelled",
        invtype: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }

  getIRBMStackAcceptedResult(index: any, result: any) {
    if (result.invoiceType == '01') {
      return {
        invstatus: "Accepted",
        invtype: "Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '02') {
      return {
        invstatus: "Accepted",
        invtype: "Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '03') {
      return {
        invstatus: "Accepted",
        invtype: "Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '04') {
      return {
        invstatus: "Accepted",
        invtype: "Refund Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '11') {
      return {
        invstatus: "Accepted",
        invtype: "Self-billed Invoice",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '12') {
      return {
        invstatus: "Accepted",
        invtype: "Self-billed Credit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '13') {
      return {
        invstatus: "Accepted",
        invtype: "Self-billed Debit Note",
        value: result.invoiceTypeValue,
      };
    }
    if (result.invoiceType == '14') {
      return {
        invstatus: "Accepted",
        invtype: "Self-billed Refund Note",
        value: result.invoiceTypeValue,
      };
    }
  }
}
