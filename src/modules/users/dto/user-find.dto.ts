import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { PageOptionsDto } from "../../../common/dto/page-options.dto";

export class UserFindDto extends PageOptionsDto {
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  customerInfo?: string; // name, phone, email
}
