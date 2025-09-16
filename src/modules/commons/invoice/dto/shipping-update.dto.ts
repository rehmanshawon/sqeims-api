import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  IsEnum,
  ValidateIf,
} from "class-validator";
import { Transform } from "class-transformer";
import { PartyIdentificationType } from "src/common/constants/party-type";

export class ShippingUpdateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter shipping status" })
  // @IsBoolean()
  @Transform(({ value }) => ([true, "true"].includes(value)))
  status?: boolean;

  @ApiProperty({ type: "enum", enum: PartyIdentificationType })
  @IsNotEmpty({ message: "Please enter shipping category" })
  @IsEnum(PartyIdentificationType, {
    message:
      "shipping identification type must be one of bussiness or malaysian individual or non malaysian individual ",
  })
  identificationType: PartyIdentificationType;

  @ApiProperty()
  @IsOptional({ message: "Please enter a shipping registratio number" })
  @IsString()
  registrationNo: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a shipping Mykad identification number" })
  @IsString()
  mykadIdNo: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a shipping passport number" })
  @IsString()
  passportNumber: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a shipping TIN" })
  @IsString()
  tin: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a shipping name" })
  @IsString()
  name: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter user shipping address" })
  @IsString()
  address: string;

  @ApiPropertyOptional({ type: "string", format: "binary", required: true })
  @ValidateIf((obj) => obj.hasOwnProperty("resource"))
  @IsOptional({
    message:
      "Please upload your party image, accepted file format pdf|jpg|jpeg|png only",
  })
  resource: Express.Multer.File;
}
