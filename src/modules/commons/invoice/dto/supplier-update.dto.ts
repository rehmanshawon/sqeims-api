import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsOptional,
  IsEmail,
  IsString,
  IsNotEmpty,
  IsEnum,
  ValidateIf,
} from "class-validator";
import { Transform } from "class-transformer";
import { PartyIdentificationType } from "src/common/constants/party-type";

export class SupplierUpdateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter supplier status" })
  // @IsBoolean()
  @Transform(({ value }) => ([true, "true"].includes(value)))
  status?: boolean;

  @ApiProperty({ type: "enum", enum: PartyIdentificationType })
  @IsNotEmpty({ message: "Please enter supplier category" })
  @IsEnum(PartyIdentificationType, {
    message:
      "supplier identification type must be one of bussiness or malaysian individual or non malaysian individual ",
  })
  identificationType: PartyIdentificationType;

  @ApiProperty()
  @IsOptional({ message: "Please enter a supplier registration number" })
  @IsString()
  registrationNo: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a supplier Mykad identification number" })
  @IsString()
  mykadIdNo: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a supplier passport number" })
  @IsString()
  passportNumber: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a supplier sst registration number" })
  @IsString()
  sstRegistrationNumber: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a supplier TIN" })
  @IsString()
  TIN: string;

  @ApiProperty()
  @IsOptional({
    message: "Please enter a supplier tourism tax registration number",
  })
  @IsString()
  tourismTaxRegistrationNumber: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a supplier name" })
  @IsString()
  name: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter user supplier address" })
  @IsString()
  address: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a supplier email" })
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a supplier website" })
  @IsString()
  website: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a supplier contact number" })
  @IsString()
  contactNumber: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a supplier bank account number" })
  @IsString()
  bankAccountNumber: string;

  @ApiPropertyOptional({ type: "string", format: "binary", required: true })
  @ValidateIf((obj) => obj.hasOwnProperty("resource"))
  @IsOptional({
    message:
      "Please upload your supplier image, accepted file format pdf|jpg|jpeg|png only",
  })
  resource: Express.Multer.File;
}
