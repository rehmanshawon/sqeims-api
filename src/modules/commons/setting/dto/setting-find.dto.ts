import { ApiProperty } from "@nestjs/swagger";
import { ArrayMaxSize, ArrayMinSize, ArrayNotEmpty } from "class-validator";
import { PageOptionsDto } from "../../../../common/dto/page-options.dto";

export class SettingFindDto extends PageOptionsDto {
  @ApiProperty({ isArray: true, type: [String] })
  // @IsNotEmpty()
  // @MinLength(1)
  // @MaxLength(20)
  // @MaxLength(20, {each: true}) //char len;
  @ArrayNotEmpty()
  @ArrayMinSize(1)
  @ArrayMaxSize(20)
  keys: string[];
}
