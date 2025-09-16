import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, MinLength } from "class-validator";
import { Match } from "../../../common/validators/match.decorator";

export class ChangePasswordDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter your old password" })
  oldPassword: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a password" })
  @MinLength(8, { message: "Password must be a minimum of 8 characters" })
  password: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a confirm password" })
  @Match("password", { message: "Password and confirm password do not match" })
  confirmPassword: string;
}
