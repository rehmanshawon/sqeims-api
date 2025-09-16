import {
  Body,
    Get, Param, ParseIntPipe, Post, Put, Res, UseInterceptors,Controller, UseGuards
  } from "@nestjs/common";
  import { ApiOperation, ApiBearerAuth, ApiConsumes } from "@nestjs/swagger";
import { Paginate, PaginateQuery, Paginated } from 'nestjs-paginate';
import { AppAuthGuard } from "src/modules/auth/guards/app-auth.guard";
import { PermissionControlGuard } from 'src/modules/auth/guards/permission-control.guard';
import DepartmentEntity from '../entities/department.entity';
import { FileInterceptor } from "@nestjs/platform-express";
import { diskStorage } from "multer";
import { allImageAndDocExcelFileFilter, renameFileName } from "src/common/validators/file-validator";
import { DepartmentDto } from "../dto/department.dto";
import { AuthUser } from "src/modules/auth/decorators/auth-user.decorator";
import UserEntity from "src/modules/users/entities/user.entity";
import { DepartmentService } from "../services/department.service";
import { UseRoles } from "nest-access-control";
import { PermissionAction, PermissionPossession, PermissionResource } from "src/modules/role/entities/permission.entity";
import { ApiTags } from "src/common/constants/api-tags";
import { UpdateTINVerifyDto } from "../dto/update-tin-verify";
import { UserDto } from "src/modules/users/dto/user.dto";
import { DepartmentUpdateDto } from "../dto/department-update.dto";

@Controller('department')
@ApiBearerAuth()
@UseGuards(AppAuthGuard, PermissionControlGuard)
export class DepartmentController {
    constructor(private readonly departmentService: DepartmentService) {}

  @Get()
  @ApiOperation({ tags: [ApiTags.DEPARTMENT], summary: "find all departments" })
  @UseRoles({
    resource: PermissionResource.DEPARTMENT,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findAll(
    @AuthUser() user: UserDto,
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<DepartmentEntity>> {
    query.limit = query.limit && query.limit <= 500 ? query.limit : 500;
    return this.departmentService.findAll(query,user);
  }

  @Get(":id")
  @ApiOperation({ tags: [ApiTags.DEPARTMENT], summary: "get one department by id" })
  @UseRoles({
    resource: PermissionResource.DEPARTMENT,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("id", ParseIntPipe) id: number): Promise<DepartmentEntity> {
    return this.departmentService.findOne(id);
  }

  @Post()
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ tags: [ApiTags.DEPARTMENT], summary: "create new department" })
  @UseInterceptors(
    FileInterceptor("resource", {
      storage: diskStorage({
        destination: "./tmp/department-docs",
        filename: renameFileName,
      }),
      fileFilter: allImageAndDocExcelFileFilter,
    }),
  )
  @UseRoles({
    resource: PermissionResource.DEPARTMENT,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
  })
  create(
    @Body() createDepartmentDto: DepartmentDto,
    @Res() res: any,
    @AuthUser() user: UserDto,
  ): Promise<DepartmentEntity> {
      console.log(`-----------createDepartmentDto->`,createDepartmentDto)
    return this.departmentService.create(createDepartmentDto, res, user);
  }

  @Put(":id")
  @ApiConsumes("multipart/form-data")
  @ApiOperation({ tags: [ApiTags.DEPARTMENT], summary: "update department" })
  @UseInterceptors(
    FileInterceptor("resource", {
      storage: diskStorage({
        destination: "./tmp/department-docs",
        filename: renameFileName,
      }),
      fileFilter: allImageAndDocExcelFileFilter,
    }),
  )
  @UseRoles({
    resource: PermissionResource.DEPARTMENT,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  async update(
    @Param("id") id: string,
    @Body() body: DepartmentUpdateDto,
    @AuthUser() user: UserDto,
  ) {
    console.log(`-----------body->`,body)

    if (typeof body.originalPayloadMapper === 'string') {
      body.originalPayloadMapper = JSON.parse(body.originalPayloadMapper);
    }
    
    return this.departmentService.update(id, body, user);
  }

  @Put("tin-verify/:id")
  @ApiOperation({ tags: [ApiTags.DEPARTMENT], summary: "verify tin" })
  @UseRoles({
    resource: PermissionResource.DEPARTMENT,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  async validateTIN(  @Param("id") id: number, @Body() updateTINVerifyDto: UpdateTINVerifyDto ) {
    return this.departmentService.validateTIN(id, updateTINVerifyDto);
  }

  @Put("is-endrosed/:id")
  @ApiOperation({ tags: [ApiTags.DEPARTMENT], summary: "Endorsment verify" })
  @UseRoles({
    resource: PermissionResource.DEPARTMENT,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  async IRBMEndorsment(  @Param("id") id: number ) {
    return this.departmentService.IRBMEndorsment(id);
  }
}
