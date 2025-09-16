import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class LoginBusinessAppDto {
  @ApiProperty({ example: "string" })
  @IsNotEmpty()
  @IsString()
  readonly appId: string;

  @ApiProperty({ example: "string" })
  @IsString()
  @IsNotEmpty()
  readonly appSecret: string;
}
