import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsOptional,
  IsEmail,
  IsString,
  IsNotEmpty,
  ValidateIf,
  MaxLength,
  Matches,
  Length,
  Validate,
  ValidationArguments, IsEnum, IsObject,
} from "class-validator";
import { DTORegExp } from "src/common/validators/dtoValidator";
import { UniqueDepartmentValidation } from "../validator/uniqueDepartment.validator";
import { IsNotNAConstraint } from "../../invoice/validator/notNAConstraint.validator";
import { CustomPostCodeLength } from "../../invoice/validator/customPostCodeLength.validator";
import { PartyCountryValidation } from "../../invoice/validator/partyCountry.validator";
import { Trim } from "src/common/decorators/transforms.decorator";
import { Transform } from "class-transformer";
import { allTemplateCodeEnums, TemplateCodeEnum } from "../entities/enum/template-code.enum";



export class DepartmentSettingsDto {

  @ApiProperty()
  @IsOptional()
  failedEmailNotification: boolean;

  @ApiProperty()
  @IsOptional()
  dailyEmailNotification: boolean;

  @ApiProperty()
  @IsOptional()
  weeklyEmailNotification: boolean;

  @ApiProperty()
  @IsOptional()
  monthlyEmailNotification: boolean;

  @ApiProperty()
  @IsOptional()
  // @Transform(({ value }) => (value === undefined || value === '' ? false : true))
  manualUploadInvoice: boolean;

  @ApiProperty()
  @IsOptional()
  sftpStatus: boolean;

}

export class DepartmentDto {
  //Name...........................................................
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter an entity name" })
  // @Matches(DTORegExp.COM_LETTERS_AND_NUMBERS_NOT_ONLY_NUMBER.regex, {
  //   message: DTORegExp.COM_LETTERS_AND_NUMBERS_NOT_ONLY_NUMBER.message(
  //     "The department name is not aligned with the standard format",
  //   ),
  // })
  @MaxLength(100, {
    message:
      "The entity name is not aligned with the standard format. Length must be at most 100.",
  })
  @IsString({
    message:
      "The entity name is not aligned with the standard format. The field must be string.",
  })
  @Validate(UniqueDepartmentValidation)
  name: string;

  //Company Code...........................................................
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a Company Code" })
  @IsString({
    message:
      "The entity name is not aligned with the standard format. The field must be string.",
  })
  companyCode: string;

  //Email...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(50, {
    message:
      "The entity email is not aligned with the standard format. Length must be at most 50.",
  })
  @IsEmail(
    { ignore_max_length: true },
    {
      message:
        "The entity email is not aligned with the standard format. Must be a valid email.",
    },
  )
  email: string;


  //Phone...........................................................
  @ApiProperty()
  @IsString()
  @ValidateIf(
    (o, value) =>
      value !== null && value !== undefined && value !== "" && value !== "NA",
  )
  phone: string;

  //TIN...........................................................
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a TIN number" })
  @MaxLength(13, {
    message:
      "The TIN is not in standard format. The field must be at most 13 characters long",
  })
  @Matches(DTORegExp.BOTH_LETTER_AND_DIGIT.regex, {
    message: DTORegExp.BOTH_LETTER_AND_DIGIT.message(
      "The TIN is not in standard format",
    ),
  })
  @IsString({
    message:
      "The  TIN is not in standard format. The field must be string.",
  })
  TIN: string;

  //SST Reg. No...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional({ message: "Please enter a sst registration number" })
  // @Length(0, 17, {
  //   message:
  //     "The SST registration number does not follow the standard format. Length must be at most 17 characters long.",
  // })
  // @Matches(DTORegExp.BOTH_LETTER_DIGIT_AND_HYPHEN.regex, {
  //   message: DTORegExp.BOTH_LETTER_DIGIT_AND_HYPHEN.message(
  //     "The SST registration number does not follow the standard format",
  //   ),
  // })
  @IsString({
    message:
      "The SST registration number does not follow the standard format. The field must be string.",
  })
  sstRegNo: string;

  //Tourism tax rag no...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional({
    message: "Please enter a tourism tax registration number",
  })
  @IsString()
  ttRegNo: string;

  //Business Registration Number...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  bizRegNo: string;

  //MISC Code...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  miscCode: string;

  //Business Activity Description...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  bizActivityDes: string;

  //Bank Acc. No...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @MaxLength(50, {
    message: "Bank Account is not in standard format.",
  })
  @IsString({ message: "Bank Account is not in standard format." })
  @Matches(DTORegExp.ONLY_NUMBER_AND_HYPHEN.regex, {
    message: "Bank Account is not in standard format.",
  })
  bankAccNo: string;

  //Website...........................................................
  @ApiPropertyOptional({ required: false })
  @IsOptional({ message: "Please enter a website address" })
  @IsString()
  website: string;

  //Address...........................................................
  // @ApiProperty()
  // @IsNotEmpty({ message: "Please enter a address" })
  // @MaxLength(300, { message: "Address length must be at most 300." })
  // // @Matches(DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  // //   message: DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  // //     "Address is not aligned with the standard format",
  // //   ),
  // // })
  // @IsString({ message: "Address must be string" })
  // officeAddress: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional({ message: "The Issuer's Digital Signature is missed." })
  @MaxLength(350, {
    message: "The Issuer's Digital Signature is not in standard format.",
  })
  issuerDigitalSignature: string;

  //Status...........................................................
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter entity status" })
  // @Transform(({ value }) => (value == "true" ? true : false))
  status: boolean;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  inbound: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  outbound: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  logs: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  processing: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  backup: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  archive: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  outboundJson: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  outboundPdf: string;


  @ApiPropertyOptional({ type: Object, required: false })
  @IsOptional()
  @IsString()
  originalPayloadMapper: string;
  
  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  clientOutbound: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  clientOutboundPdf: string;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  clientOutboundJson: string;

  //Signature...........................................................
  // @ApiPropertyOptional({ type: "string", format: "binary", required: true })
  // @ValidateIf((obj) => obj.hasOwnProperty("resource"))
  // @IsOptional({
  //   message:
  //     "Please upload the digital signature image, accepted file format pdf|jpg|jpeg|png only",
  // })
  // resource: Express.Multer.File;

  uuid: string;

  @ApiProperty({ example: "Plaza Sentral" })
  @Validate(IsNotNAConstraint)
  @MaxLength(150, { message: (args: ValidationArguments) => `Entity Address line 1 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `Entity Address line 1 must be string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Entity address line 1` })
  addressLine1: string;

  @ApiProperty({ example: "Apt 101" })
  @IsOptional()
  @MaxLength(150, { message: (args: ValidationArguments) => `Entity Address line 2 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `Entity Address line 2 must be string` })
  addressLine2: string;

  @ApiProperty({ example: "Building 1" })
  @IsOptional()
  @MaxLength(150, { message: (args: ValidationArguments) => `Entity Address line 3 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `Entity Address line 3 must be string` })
  addressLine3: string;

  @ApiProperty({ example: "25150" })
  @IsOptional()
  @Validate(CustomPostCodeLength, [1, 50])
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `Entity Post code is required` })
  @Validate(IsNotNAConstraint)
  @MaxLength(150, { message: (args: ValidationArguments) => `Entity Post code length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `Entity Post code must be string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Entity post code` })
  postCode: string;

  @ApiProperty({ example: "Kuantan" })
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `Entity City is required` })
  @Validate(IsNotNAConstraint)
  @MaxLength(50, { message: (args: ValidationArguments) => `Entity City length must be at most 50.` })
  // @IsString({ message: (args: ValidationArguments) => `Entity City must be a string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Entity city` })
  @Trim()
  city: string;

  @ApiProperty({ example: "14" })
  @Validate(IsNotNAConstraint)
  @MaxLength(50, { message: (args: ValidationArguments) => `Entity State length must be at most 50.` })
  // @IsString({ message: (args: ValidationArguments) => `Entity State must be a string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Entity state` })
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `Entity State is required` })
  @Trim()
  state: string;

  @ApiProperty({ example: "MYS" })
  @Validate(IsNotNAConstraint)
  // @Matches(DTORegExp.ONLY_LETTERS.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.ONLY_LETTERS.message(`Entity Country`),
  // })
  // @MaxLength(3, { message: (args: ValidationArguments) => `Entity Country length must be at most 3 like MYS` })
  // @IsString({ message: (args: ValidationArguments) => `Entity Country must be a string.` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Entity country.` })
  @Trim()
  country: string;


  @ApiProperty({ type: "enum", enum: TemplateCodeEnum, required: false })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @Matches(DTORegExp.NO_SPECIAL_CHARACTERS.regex, {
    message: DTORegExp.NO_SPECIAL_CHARACTERS.message("TemplateCodeEnum"),
  })
  @IsEnum(TemplateCodeEnum, {
    message: "TemplateCodeEnum must be one of " +
      allTemplateCodeEnums().map((key) => TemplateCodeEnum[key]).join(", "),
  })
  templateCode: TemplateCodeEnum;

  @ApiProperty()
  @IsOptional()
  settings: DepartmentSettingsDto;

  @ApiPropertyOptional({ required: false })
  @IsOptional()
  @IsString()
  logoUrl: string;

}


