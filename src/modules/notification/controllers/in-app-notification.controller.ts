import { Body, Controller, Get, Param, Post, Put, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiSecurity } from "@nestjs/swagger";
import { UseRoles } from "nest-access-control";
import { Paginate, PaginateQuery, Paginated } from "nestjs-paginate";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";
import { PermissionAction, PermissionPossession, PermissionResource } from "src/modules/role/entities/permission.entity";
import { InAppNotificationService } from "../services/in-app-notification.service";
import InAppNotificationEntity from "../entities/in-app-notification.entity";
import { ApiTags } from "src/common/constants/api-tags";
import { InAppNotificationDto } from "../dto/in-app-notification.dto";
import { UserDto } from "src/modules/users/dto/user.dto";
import { AuthUser } from "src/modules/auth/decorators/auth-user.decorator";

@Controller("in-app-notification")
@ApiSecurity('bearer')
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class InAppNotificationController {
    constructor(private readonly notificationService: InAppNotificationService) {}

    @Get()
    @ApiOperation({
      tags: [ApiTags.NOTIFICATION], summary: "find all in app notifications",
    })
    @UseRoles({
      resource: PermissionResource.NOTIFICATION,
      action: PermissionAction.READ,
      possession: PermissionPossession.ANY,
    })
    public findAll(
      @Paginate() query: PaginateQuery,
      @AuthUser() user: UserDto
    ): Promise<Paginated<InAppNotificationEntity>> {
      // Set maximum limit
      const MAX = 10;
      const lowLimit = query.limit ? query.limit : MAX
      query.limit = query.limit > MAX ? MAX : lowLimit;
      return this.notificationService.findAll(query, user);
    }


    @Post()
    @ApiOperation({ tags: [ApiTags.NOTIFICATION], summary: "create new notification" })
    @UseRoles({
      resource: PermissionResource.NOTIFICATION,
      action: PermissionAction.CREATE,
      possession: PermissionPossession.ANY,
    })
    create(
      @Body() dto: InAppNotificationDto,
      @AuthUser() user: UserDto
    ): Promise<InAppNotificationEntity> {
      return this.notificationService.create(dto, user);
    }
  
    @Put(":uuid")
    @ApiOperation({ tags: [ApiTags.NOTIFICATION], summary: "update notification status" })
    @UseRoles({
      resource: PermissionResource.NOTIFICATION,
      action: PermissionAction.UPDATE,
      possession: PermissionPossession.ANY,
    })
    async update(
      @Param("uuid") uuid: string,
      @AuthUser() user: UserDto
    ) {
      return this.notificationService.update(uuid, user);
    }
}