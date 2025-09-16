import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsString } from "class-validator";
import { Trim } from "src/common/decorators/transforms.decorator";
import { PageOptionsDto } from "../../../common/dto/page-options.dto";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
  PermissionStatus,
} from "../entities/permission.entity";

export class PermissionFindDto extends PageOptionsDto {
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ type: "enum", enum: PermissionResource })
  @IsOptional()
  @IsEnum(PermissionResource, {
    message: "permission status must be one of the defined",
  })
  resource: PermissionResource;

  @ApiPropertyOptional({ type: "enum", enum: PermissionAction })
  @IsOptional()
  @IsEnum(PermissionAction, { message: "action must be one of the defined" })
  action: PermissionAction;

  @ApiPropertyOptional({ type: "enum", enum: PermissionPossession })
  @IsOptional()
  @IsEnum(PermissionPossession, {
    message: "possession must be one of any or own",
  })
  possession: PermissionPossession;

  @ApiPropertyOptional()
  @IsOptional()
  @Trim()
  attributes: string;

  @ApiPropertyOptional({ type: "enum", enum: PermissionStatus })
  @IsOptional()
  @IsEnum(PermissionStatus, {
    message: "permission status must be one of active or inactive",
  })
  permissionStatus: PermissionStatus;
}
