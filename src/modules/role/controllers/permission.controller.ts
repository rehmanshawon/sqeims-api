import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation } from "@nestjs/swagger";
import Permission, {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
} from "../entities/permission.entity";
import { Paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { ApiTags } from "src/common/constants/api-tags";
import {
  PermissionCreateDto,
  PermissionUpdateDto,
} from "../dto/permission.dto";
import { PermissionService } from "../services/permission.service";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { UseRoles } from "nest-access-control";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";

@Controller("permission")
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Get()
  @ApiOperation({ tags: [ApiTags.PERMISSION], summary: "find all permissions" })
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findAll(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<Permission>> {
    // Set maximum limit
    console.log("====query===", query);
    const lowLimit = query.limit ? query.limit : 500;
    query.limit = query.limit > 500 ? 500 : lowLimit;
    return this.permissionService.findAll(query);
  }

  @Get("search")
  @ApiOperation({ tags: [ApiTags.PERMISSION], summary: "search permissions" })
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  // async find(@Query() query: PermissionFindDto) {
  async find(@Paginate() query: PaginateQuery) {
    return await this.permissionService.find(query);
  }

  @Post()
  // @ApiBody({ type: [PermissionCreateDto] })
  @ApiOperation({
    tags: [ApiTags.PERMISSION],
    summary: "create new permission",
  })
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  create(
    @Body() createPermissionDto: PermissionCreateDto,
  ): Promise<Permission> {
    console.log(">>>Query vs Body", createPermissionDto);
    return this.permissionService.create(createPermissionDto);
  }

  @Put(":id")
  @ApiOperation({ tags: [ApiTags.PERMISSION], summary: "update permission" })
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  async update(
    @Param("id", ParseIntPipe) id: number,
    permission: Permission,
    @Body() body: PermissionUpdateDto,
  ) {
    return this.permissionService.update(id, body);
  }

  @Get(":id")
  @ApiOperation({
    tags: [ApiTags.PERMISSION],
    summary: "get one permission by id",
  })
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<Permission> {
    return this.permissionService.findOne(id);
  }

  @Delete(":id")
  @ApiOperation({
    tags: [ApiTags.PERMISSION],
    summary: "delete permission by id",
  })
  @UseRoles({
    resource: PermissionResource.PERMISSION,
    action: PermissionAction.DELETE,
    possession: PermissionPossession.ANY,
  })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.permissionService.remove(id); //FUTURE: Do not really delete;
  }
}
