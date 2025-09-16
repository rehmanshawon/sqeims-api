import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Put,
  Delete,
  ParseIntPipe,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiSecurity } from "@nestjs/swagger";

import { ApiTags } from "src/common/constants/api-tags";
import { RoleService } from "../services/role.service";
import Role from "../entities/role.entity";
import { RoleCreateDto, RoleUpdateDto } from "../dto/role.dto";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { Paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { UseRoles } from "nest-access-control";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
} from "../entities/permission.entity";
import { AuthUser } from "src/modules/auth/decorators/auth-user.decorator";
import UserEntity from "../../users/entities/user.entity";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";

@Controller("role")
@ApiSecurity('bearer')
@ApiBearerAuth('token')
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get()
  @ApiOperation({ tags: [ApiTags.ROLE], summary: "find all roles" })
  @UseRoles({
    resource: PermissionResource.ROLE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findAll(
    @Paginate() query: PaginateQuery,
    @AuthUser() user: UserEntity,
  ): Promise<Paginated<Role>> {
    // Set maximum limit
    const lowLimit = query.limit ? query.limit : 500;
    query.limit = query.limit > 500 ? 500 : lowLimit;
    return this.roleService.findAll(query, user);
  }

  // @Get('search')
  // @ApiOperation({ tags: [ApiTags.ROLE], summary: 'search roles' })
  // // async find(@Query() query: RoleFindDto) {
  // async find(@Paginate() query: PaginateQuery) {
  //     return await this.roleService.find(query);
  // }

  @Post()
  // @ApiBody({ type: [RoleCreateDto] })
  @ApiOperation({ tags: [ApiTags.ROLE], summary: "create new role" })
  @UseRoles({
    resource: PermissionResource.ROLE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  create(@Body() createRoleDto: RoleCreateDto): Promise<Role> {
    return this.roleService.create(createRoleDto);
  }

  @Put(":id")
  @ApiOperation({ tags: [ApiTags.ROLE], summary: "update role" })
  @UseRoles({
    resource: PermissionResource.ROLE,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  async update(
    @Param("id", ParseIntPipe) id: number,
    role: Role,
    @Body() body: RoleUpdateDto,
  ) {
    return this.roleService.update(id, body);
  }

  @Get(":id")
  @ApiOperation({ tags: [ApiTags.ROLE], summary: "get one role by id" })
  @UseRoles({
    resource: PermissionResource.ROLE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<Role> {
    return this.roleService.findOne(id);
  }

  @Delete(":id")
  @ApiOperation({ tags: [ApiTags.ROLE], summary: "delete role by id" })
  @UseRoles({
    resource: PermissionResource.ROLE,
    action: PermissionAction.DELETE,
    possession: PermissionPossession.ANY,
  })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.roleService.remove(id); // Do not really delete;
  }
}
