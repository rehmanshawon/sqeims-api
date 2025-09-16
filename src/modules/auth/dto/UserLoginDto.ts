import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class UserLoginDto {
  @ApiProperty({ example: "ashraf@skillquotient.net" })
  @IsNotEmpty()
  @IsString()
  readonly emailOrPhone: string;

  @ApiProperty({ example: "P@ssw0rd"})
  @IsString()
  @IsNotEmpty()
  readonly password: string;
}
