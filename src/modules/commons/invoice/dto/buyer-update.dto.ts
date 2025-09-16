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

export class BuyerUpdateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter buyer status" })
  // @IsBoolean()
  @Transform(({ value }) => ([true, "true"].includes(value)))
  status?: boolean;

  @ApiProperty({ type: "enum", enum: PartyIdentificationType })
  @IsNotEmpty({ message: "Please enter buyer category" })
  @IsEnum(PartyIdentificationType, {
    message:
      "buyer identification type must be one of bussiness or malaysian individual or non malaysian individual ",
  })
  identificationType: PartyIdentificationType;

  @ApiProperty()
  @IsOptional({ message: "Please enter a buyer registratio number" })
  @IsString()
  registrationNo: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a buyer Mykad identification number" })
  @IsString()
  mykadIdNo: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a buyer passport number" })
  @IsString()
  passportNumber: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a buyer sst registration number" })
  @IsString()
  sstRegistrationNumber: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a buyer TIN" })
  @IsString()
  TIN: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a buyer name" })
  @IsString()
  name: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter user buyer address" })
  @IsString()
  address: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a buyer email" })
  @IsEmail()
  email: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a buyer website" })
  @IsString()
  website: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a buyer contact number" })
  @IsString()
  contactNumber: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a buyer bank account number" })
  @IsString()
  bankAccountNumber: string;

  // @IsNotEmpty()
  // roles_obj: RoleEntity[];

  @ApiPropertyOptional({ type: "string", format: "binary", required: true })
  @ValidateIf((obj) => obj.hasOwnProperty("resource"))
  @IsOptional({
    message:
      "Please upload your buyer image, accepted file format pdf|jpg|jpeg|png only",
  })
  resource: Express.Multer.File;
}
