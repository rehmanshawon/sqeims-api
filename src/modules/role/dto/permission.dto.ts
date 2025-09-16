import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsString } from "class-validator";
import { Trim } from "../../../common/decorators/transforms.decorator";
import {
  PermissionAction,
  PermissionPossession,
  PermissionResource,
  PermissionStatus,
} from "../entities/permission.entity";
// import { PermissionStatus } from '../entities/permission.entity';

// @ApiExtraModels(ExtraModel)
export class PermissionCreateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter title" })
  @IsString()
  @Trim()
  title: string;

  @ApiProperty({ type: "enum", enum: PermissionResource })
  @IsNotEmpty({ message: "Please select resource" })
  @IsEnum(PermissionResource, {
    message: "permission status must be one of the defined",
  })
  @IsString()
  resource: PermissionResource;

  @ApiProperty({ type: "enum", enum: PermissionAction })
  @IsNotEmpty({ message: "Please select action" })
  @IsEnum(PermissionAction, { message: "action must be one of the defined" })
  @IsString()
  action: PermissionAction;

  @ApiProperty({ type: "enum", enum: PermissionPossession })
  @IsNotEmpty({ message: "Please select possession" })
  @IsEnum(PermissionPossession, {
    message: "possession must be one of any or own",
  })
  @IsString()
  possession: PermissionPossession;

  @ApiProperty({ type: "string", default: "*" })
  @IsNotEmpty({ message: "Please enter attributes" })
  @IsString()
  @Trim()
  attributes: string;

  @ApiProperty({ type: "enum", enum: PermissionStatus })
  @IsNotEmpty({ message: "Please select permission status" })
  @IsEnum(PermissionStatus, {
    message: "permission status must be one of active or inactive",
  })
  @IsString()
  permissionStatus: PermissionStatus;
}

export class PermissionUpdateDto extends PermissionCreateDto {
  // @ApiProperty()
  // @IsNotEmpty()
  // id?: number;
}
