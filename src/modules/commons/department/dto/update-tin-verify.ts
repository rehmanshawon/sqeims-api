import { ApiProperty } from "@nestjs/swagger";
import {
  IsNotEmpty,
} from "class-validator";
export class UpdateTINVerifyDto {

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a TIN identification value number" })
  identificationValue: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a TIN identification type" })
  identificationType: string;
}
