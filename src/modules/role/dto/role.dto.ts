import { ApiProperty } from "@nestjs/swagger";
import { IsArray, IsEmpty, IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { Trim } from "../../../common/decorators/transforms.decorator";
import { RoleStatus } from "../entities/role.entity";
// import { RoleStatus } from '../entities/role.entity';

// @ApiExtraModels(ExtraModel)
export class RoleCreateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter title" })
  @Trim()
  @IsString()
  title: string;

  @ApiProperty({ type: "enum", enum: RoleStatus })
  @IsNotEmpty({ message: "Please enter role status" })
  @IsEnum(RoleStatus, {
    message: "role status must be one of active or inactive",
  })
  @IsString()
  roleStatus: RoleStatus;

  @ApiProperty({type: "integer" })
  @IsOptional()
  parentId: number;

  @ApiProperty({ isArray: true, type: "integer" })
  @IsNotEmpty({ message: "Please select permissions" })
  @IsArray()
  public permissions: number[]; //PermissionEntity[]
}

export class RoleUpdateDto extends RoleCreateDto {
  // @ApiProperty()
  // @IsNotEmpty()
  // id?: number;
}
