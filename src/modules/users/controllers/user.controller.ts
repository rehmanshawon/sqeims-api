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
  Patch,
  Res,
} from "@nestjs/common";
import { ApiOperation, ApiBearerAuth, ApiSecurity } from "@nestjs/swagger";

import {
  UpdateProfilePassDto,
  UserCreateDto,
  UserUpdateDto,
} from "../dto/user.dto";
import { UserService } from "../services/user.service";
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { Paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { AuthUser } from "src/modules/auth/decorators/auth-user.decorator";
import UserEntity from "../entities/user.entity";
import {ApiTags} from "../../../common/constants/api-tags";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";
import { UseRoles } from "nest-access-control";
import { PermissionAction, PermissionPossession, PermissionResource } from "src/modules/role/entities/permission.entity";

@Controller("user")
@ApiSecurity('bearer')
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  @ApiOperation({ tags: [ApiTags.USER], summary: "find all users" })
  @UseRoles({
    resource: PermissionResource.USER,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findAll(
    @AuthUser() user,
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<UserEntity>> {
    // Set maximum limit
    const lowLimit = query.limit ? query.limit : 500;
    query.limit = query.limit > 500 ? 500 : lowLimit;
    return this.userService.findAll(query,user);
  }

  // @Get('get-fullnames')
  // @ApiOperation({ tags: [ApiTags.USER], summary: 'Get full names by ids' })
  // // @UseRoles({
  // // 	resource: PermissionResource.USER,
  // // 	action: PermissionAction.READ,
  // // 	possession: PermissionPossession.ANY
  // // })
  // getBulk(@Query('ids') ids: Array<number>): Promise<object> {
  //   //console.log('>>>>keys', ids, typeof(ids), ids.length);
  //   return this.userService.getFullnames(ids);
  // }

  @Get("supervisors")
  @ApiOperation({ tags: [ApiTags.USER], summary: "find all supervisor users" })
  @UseRoles({
    resource: PermissionResource.USER,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findSupervisor(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<UserEntity>> {
    // Set maximum limit
    const lowLimit = query.limit ? query.limit : 500;
    query.limit = query.limit > 500 ? 500 : lowLimit;
    return this.userService.findAllSupervisor(query);
  }

  @Patch("change-password")
  @ApiOperation({ tags: [ApiTags.USER], summary: "change my profile password" })
  // @UseRoles({
  //   resource: PermissionResource.PROFILE,
  //   action: PermissionAction.UPDATE,
  //   possession: PermissionPossession.OWN,
  // })
  async updateMyProfilePass(
    @AuthUser() user: UserEntity,
    @Body() body: UpdateProfilePassDto,
    @Res() res: any,
  ) {
    return this.userService.updateMyProfilePass(user, body, res);
  }

  @Post()
  @ApiOperation({ tags: [ApiTags.USER], summary: "create new user" })
  @UseRoles({
    resource: PermissionResource.USER,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  create(@AuthUser() user,@Body() createUserDto: UserCreateDto): Promise<UserEntity> {
    return this.userService.create(createUserDto, user?.id);
  }

  @Put(":id")
  @ApiOperation({ tags: [ApiTags.USER], summary: "update user" })
  @UseRoles({
    resource: PermissionResource.USER,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  async update(
    @AuthUser() user,
    @Param("id", ParseIntPipe) id: number,
    @Body() body: UserUpdateDto,
  ) {
    return this.userService.update(id, body,  user?.id);
  }

  // @Get('search')
  // @ApiOperation({ tags: [ApiTags.USER], summary: 'search users' })
  // async find(@Query() query: UserFindDto) {
  // 	return await this.userService.find(query);
  // }

  @Get(":id")
  @ApiOperation({ tags: [ApiTags.USER], summary: "get one user by id" })
  @UseRoles({
    resource: PermissionResource.USER,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<UserEntity> {
    return this.userService.findOne(id);
  }


  @Get("profile/:id")
  @ApiOperation({ tags: [ApiTags.USER], summary: "get one user by id" })
  @UseRoles({
    resource: PermissionResource.PROFILE,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findProfile(@Param("id", ParseIntPipe) id: number): Promise<UserEntity> {
    return this.userService.findOne(id);
  }



  @Delete(":id")
  @ApiOperation({ tags: [ApiTags.USER], summary: "delete user by id" })
  @UseRoles({
    resource: PermissionResource.USER,
    action: PermissionAction.DELETE,
    possession: PermissionPossession.ANY,
  })
  remove(@Param("id", ParseIntPipe) id: number): Promise<void> {
    return this.userService.remove(id);
  }
}
