import {
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiSecurity } from "@nestjs/swagger";
import { ApiTags } from "src/common/constants/api-tags";
import { Paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { Notification2Service } from "../services/notification2.service";
import NotificationEntity from "../entities/notification.entity";
import { DeleteResult } from "typeorm";
import {
  NotificationCreateDto,
  NotificationUpdateDto,
  TestEmailDTO,
} from "../dto/notification.dto";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";
import { UseRoles } from "nest-access-control";
import { PermissionAction, PermissionPossession, PermissionResource } from "src/modules/role/entities/permission.entity";

@Controller("notification")
@ApiSecurity('bearer')
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class NotificationController {
  constructor(private readonly notificationService: Notification2Service) {}

  @Get()
  @ApiOperation({
    tags: [ApiTags.NOTIFICATION],
    summary: "find all notifications",
  })
  @UseRoles({
    resource: PermissionResource.NOTIFICATION,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findAll(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<NotificationEntity>> {
    // Set maximum limit
    const lowLimit = query.limit ? query.limit : 500
    query.limit = query.limit > 500 ? 500 : lowLimit;
    return this.notificationService.findAll(query);
  }

  @Get(":id")
  @ApiOperation({
    tags: [ApiTags.NOTIFICATION],
    summary: "get notification details by id",
  })
  @UseRoles({
    resource: PermissionResource.NOTIFICATION,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<NotificationEntity> {
    return this.notificationService.findOne(id);
  }

  @Post()
  @ApiOperation({
    tags: [ApiTags.NOTIFICATION],
    summary: "create new notification",
  })
  @UseRoles({
    resource: PermissionResource.NOTIFICATION,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  create(
    @Body() createNotificationDto: NotificationCreateDto,
  ): Promise<NotificationEntity> {
    return this.notificationService.create(createNotificationDto);
  }

  @Put("update/:id")
  @ApiOperation({
    tags: [ApiTags.NOTIFICATION],
    summary: "update notification",
  })
  @UseRoles({
  	resource: PermissionResource.NOTIFICATION,
  	action: PermissionAction.UPDATE,
  	possession: PermissionPossession.ANY
  })
  async update(
    @Param("id", ParseIntPipe) id: Number,
    @Body() body: NotificationUpdateDto,
  ) {
    return this.notificationService.update(+id, body);
  }

  @Delete(":id")
  @ApiOperation({
    tags: [ApiTags.NOTIFICATION],
    summary: "delete notification by id",
  })
  @UseRoles({
    resource: PermissionResource.NOTIFICATION,
    action: PermissionAction.DELETE,
    possession: PermissionPossession.ANY,
  })
  remove(@Param("id") id: string): Promise<DeleteResult> {
    console.log("notification delete ", id);
    return this.notificationService.remove(id); //TODO: Do not really delete;
  }

  @Post('InvoiceStatusesSummary')
  @ApiOperation({
    tags: [ApiTags.NOTIFICATION],
    summary: "Test notification",
  })
  @UseRoles({
    resource: PermissionResource.NOTIFICATION,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  sendNotification(
    @Body() property: TestEmailDTO,
  ): Promise<any> {
    
    if (process.env.ENVIRONMENT === 'production') {
      throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
    }
    return this.notificationService.sendNotificationsForCompany(property.companyId, property.emailType);
  }

}
