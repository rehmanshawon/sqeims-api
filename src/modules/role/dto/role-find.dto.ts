import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsEnum, IsOptional, IsString } from "class-validator";
import { PageOptionsDto } from "../../../common/dto/page-options.dto";
import { RoleStatus } from "../entities/role.entity";
// import { RoleStatus } from '../entities/role.entity';

export class RoleFindDto extends PageOptionsDto {
  @ApiPropertyOptional({ type: String })
  @IsOptional({ message: "Please enter role title" })
  @IsString()
  title?: string;

  @ApiPropertyOptional({ type: "enum", enum: RoleStatus })
  @IsOptional({ message: "Please enter role status" })
  @IsEnum(RoleStatus, {
    message: "role status must be one of active or inactive",
  })
  @IsString()
  roleStatus: RoleStatus;
}
