import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsNumber, IsString } from "class-validator";
import { Trim } from "../../../../common/decorators/transforms.decorator";

// @ApiExtraModels(ExtraModel)
export class SettingCreateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter key" })
  @IsString()
  @Trim()
  key: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter value" })
  @IsString()
  @Trim()
  val: string;
}

export class SettingUpdateDto extends SettingCreateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter id" })
  @IsNumber()
  id?: number;
}
