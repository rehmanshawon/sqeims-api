import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";
import { ProfilePassDto } from "src/modules/users/dto/user.dto";

export class ForgetPassDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  // @IsEmail()
  emailOrPhone: string;
}

export class ValidateForgetPassDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  token: string;
}

export class UpdateForgetPassDto extends ProfilePassDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  token: string;
}
