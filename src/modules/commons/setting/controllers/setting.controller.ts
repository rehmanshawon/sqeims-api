import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Delete,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiSecurity } from "@nestjs/swagger";

import { ApiTags } from "src/common/constants/api-tags";
import { SettingService } from "../services/setting.service";
import Setting from "../entities/setting.entity";
import { SettingCreateDto } from "../dto/setting.dto";
import { JwtAuthGuard } from "src/modules/auth/guards/jwt-auth.guard";
import { Paginate, Paginated, PaginateQuery } from "nestjs-paginate";
import { UseRoles } from "nest-access-control";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
} from "src/modules/role/entities/permission.entity";
import { PermissionControlGuard } from "src/modules/auth/guards/permission-control.guard";

@Controller("setting")
@ApiSecurity("bearer")
@ApiBearerAuth("token")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionControlGuard)
export class SettingController {
  constructor(private readonly settingService: SettingService) { }

  @Get()
  @ApiOperation({ tags: [ApiTags.SETTING], summary: "find all settings" })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  public findAll(
    @Paginate() query: PaginateQuery,
  ): Promise<Paginated<Setting>> {
    // Set maximum limit
    query.limit = query.limit > 500 ? 500 : query.limit ? query.limit : 500;
    return this.settingService.findAll(query);
  }

  @Get("get/:key")
  @ApiOperation({ tags: [ApiTags.SETTING], summary: "get one setting by key" })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  findOne(@Param("key") key: string): Promise<string | boolean> {
    return this.settingService.get(key);
  }

  @Post("set/:key")
  // @ApiBody({ type: [SettingCreateDto] })
  @ApiOperation({ tags: [ApiTags.SETTING], summary: "set one setting by key" })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  create(@Body() createSettingDto: SettingCreateDto): Promise<Setting> {
    return this.settingService.set(createSettingDto);
  }

  @Get("get-bulk")
  @ApiOperation({ tags: [ApiTags.SETTING], summary: "get settings by keys" })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getBulk(@Query("keys") keys: string[] | string): Promise<object> {
    console.log(">>>>keys", keys, typeof keys, keys.length);
    return this.settingService.getBulk(keys);
  }

  @Get("get-env")
  @ApiOperation({ tags: [ApiTags.SETTING], summary: "get settings by keys" })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.READ,
    possession: PermissionPossession.ANY,
  })
  getEnv(): any {
    //console.log(">>>>keys", keys, typeof keys, keys.length);
    let providerSettings: { loadedProvider: string; manual_upload: string; client_sftp: string } = {
      loadedProvider: 'azure',
      manual_upload: 'false',
      client_sftp: 'false'
    };
    providerSettings.loadedProvider = process.env.STORAGE_PROVIDER || 'azure'; // Default to 'azure'
    providerSettings.manual_upload = process.env.MANUAL_UPLOAD || 'false';
    providerSettings.client_sftp = process.env.CLIENT_SFTP || 'false';
    return providerSettings;
  }

  @Post("set-bulk")
  // @ApiBody({ type: [SettingCreateDto] })
  @ApiOperation({
    tags: [ApiTags.SETTING],
    summary: "set bulk settings by keys",
  })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.UPDATE,
    possession: PermissionPossession.ANY,
  })
  setBulk(@Body() createSettingDto: SettingCreateDto[]): Promise<Setting[]> {
    console.log(">>>>>createSettingDto", createSettingDto);
    return this.settingService.setBulk(createSettingDto);
  }

  @Delete(":key")
  @ApiOperation({
    tags: [ApiTags.SETTING],
    summary: "delete one setting by key",
  })
  @UseRoles({
    resource: PermissionResource.SETTING,
    action: PermissionAction.DELETE,
    possession: PermissionPossession.ANY,
  })
  remove(@Param("key") key: string): Promise<void> {
    return this.settingService.remove(key); // Do not really delete;
  }
}
