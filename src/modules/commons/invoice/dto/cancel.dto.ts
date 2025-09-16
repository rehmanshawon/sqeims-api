import { ApiProperty } from "@nestjs/swagger";
import {
  IsNotEmpty,
  IsString,
  MaxLength
} from "class-validator";


// * Cancel DTO
export class CancelDto {
  @ApiProperty()
  @IsString({
    message: "The original e-invoice reference number must be string.",
  })
  @MaxLength(26, {
    message:
      "The original e-invoice reference Code/Number (UIN) is not in the standard format. Length must be at most 26.",
  })
  @IsNotEmpty({
    message: "The Original e-invoice reference number (UIN) is missed",
  })
  irbmUIN: string;

  @ApiProperty()
  @IsNotEmpty({ message: "The reason for the e-invoice cancelation is missed." })
  @IsString({
    message:
      "The reason for the e-invoice cancelation is not in the standard format. The field must be a string",
  })
  reason: string;
}
