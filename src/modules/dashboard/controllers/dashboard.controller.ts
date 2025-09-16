import { Controller, Get, UseGuards } from "@nestjs/common";
import { ApiOperation, ApiBearerAuth, ApiSecurity } from "@nestjs/swagger";

import { ApiTags } from "src/common/constants/api-tags";
import { DashboardService } from "../services/dashboard.service";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { UseRoles } from "nest-access-control";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
} from "src/modules/role/entities/permission.entity";
import { Paginate, PaginateQuery } from "nestjs-paginate";
import { AuthUser } from "src/modules/auth/decorators/auth-user.decorator";
import { InvoiceType } from "src/common/constants/invoice-type";

@Controller("dashboard")
@ApiSecurity("bearer")
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get("perfIRBMinvoiceTotalSent/stack")
  @ApiOperation({
    tags: [ApiTags.DASHBOARD],
    summary: "find one dashboard by invoicetype and partyId",
  })
  @UseRoles({
    resource: PermissionResource.DASHBOARD,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  perfIRBMinvoiceTotalSentStackChart(
    @AuthUser() user,
    @Paginate() query: PaginateQuery,
  ): Promise<any> {
    return this.dashboardService.perfIRBMinvoiceTotalSentStackChart(
      query,
      user,
    );
  }

  @Get("perfIRBMinvoiceTotalSent/pi")
  @ApiOperation({
    tags: [ApiTags.DASHBOARD],
    summary: "find one dashboard by invoicetype and partyId",
  })
  @UseRoles({
    resource: PermissionResource.DASHBOARD,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  perfIRBMinvoiceTotalSentPiChart(
    @AuthUser() user,
    @Paginate() query: PaginateQuery,
  ): Promise<any> {
    return this.dashboardService.perfIRBMinvoiceTotalSentPiChart(
      query,
      user,
    );
  }

  @Get("perfInvoiceTotalRecev/stack")
  @ApiOperation({
    tags: [ApiTags.DASHBOARD],
    summary: "find one dashboard by invoicetype and partyId",
  })
  @UseRoles({
    resource: PermissionResource.DASHBOARD,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  perfInvoiceTotalRecevStackChart(
    @AuthUser() user,
    @Paginate() query: PaginateQuery,
  ): Promise<any> {
    return this.dashboardService.perfInvoiceTotalRecStackChart(query, user);
  }

  @Get("perfInvoiceTotalRecev/pi")
  @ApiOperation({
    tags: [ApiTags.DASHBOARD],
    summary: "find one dashboard by invoicetype and partyId",
  })
  @UseRoles({
    resource: PermissionResource.DASHBOARD,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  perfInvoiceTotalRecevPi(
    @AuthUser() user,
    @Paginate() query: PaginateQuery,
  ): Promise<any> {
    return this.dashboardService.perfInvoiceTotalRecPiChart(query, user);
  }
}
