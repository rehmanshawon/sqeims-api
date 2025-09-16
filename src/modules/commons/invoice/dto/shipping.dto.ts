import { ApiProperty } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  IsEnum,
  Matches,
  MaxLength,
  ValidateIf,
  IsNumber,
  Validate,
  ValidationArguments,
} from "class-validator";
import { DTORegExp } from "src/common/validators/dtoValidator";
import { PartyIdentificationType } from "src/common/constants/party-type";
import { IsNotNAConstraint } from "../validator/notNAConstraint.validator";
import { CustomPostCodeLength } from "../validator/customPostCodeLength.validator";
import { CustomPostCodeFormat } from "../validator/customPostCodeFormat.validator";
import { PartyCountryValidation } from "../validator/partyCountry.validator";
import { CustomCityFormat } from "../validator/customCityFormat.validator";
import { Trim } from "../../../../common/decorators/transforms.decorator";
import { Transform } from "class-transformer";

export class ShippingDto {
  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  // @Matches(DTORegExp.ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND.regex, {
  //   message: DTORegExp.ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND.message(
  //     "Shipping recipient name is not in standard format.",
  //   ),
  // })
  @MaxLength(300, {
    message:
      "Shipping recipient name is not in standard format. Length must be at most 300.",
  })
  @IsString({
    message:
      "Shipping recipient name is not in standard format. The field must be string.",
  })
  @Transform(({ value }) => (value === undefined ? '' : value))

  name: string;

  // @ApiProperty({ type: "enum", enum: PartyType, required: false })
  // @Transform(({ value }) => (value === '' ? undefined : value))
  // @IsOptional()
  // @IsEnum(PartyType, {
  //   message:
  //     "Shipping type must be one of business or malay-individual or non-malay-individual",
  // })
  // @IsNotEmpty({ message: "Shipping type is required." })
  // type: PartyType;

  

  @ApiProperty({ type: "enum", enum: PartyIdentificationType })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsEnum(PartyIdentificationType, {
    message:
      "Shipping party type must be one of registrationNo, mykadIdNo, passportNumber, armyNumber",
  })
 // @IsNotEmpty({ message: "Please enter Shipping party identification type" })
  @Transform(({ value }) => (value === undefined ? '' : value))
  partyIdentificationType: PartyIdentificationType;

  @ApiProperty()  
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @MaxLength(12, {
    message: "Shipping Registration number length must be a maximum 12",
  })
  // @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
  //   message: DTORegExp.ONLY_HYPHEN_OR_NA.message(
  //     "The Shipping Registration number is not in standard format",
  //   ),
  // })
  @IsString({ message: "The Shipping Registration number should be string." })
  @IsNotEmpty({
    message:
      "The Shipping Registration number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.BUSINESS ||
      (value !== null && value !== undefined && value !== ""),
  )
  @Transform(({ value }) => (value === undefined ? '' : value))

  registrationNo: string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @MaxLength(12, {
    message: "Shipping Mykad Identification number length must be a maximum 12",
  })
  // @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
  //   message:
  //     "The Shipping Mykad Identification number is not in standard format: No special characters are allowed",
  // })
  @IsString({
    message: "The Shipping Mykad Identification number should be string.",
  })
  @IsNotEmpty({
    message:
      "The Shipping Mykad Identification number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.MALAY_INDIVIDUAL ||
      (value !== null && value !== undefined && value !== ""),
  )
  @Transform(({ value }) => (value === undefined ? '' : value))

  mykadIdNo: string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @MaxLength(12, {
    message: "Shipping Passport number length must be a maximum 12",
  })
  // @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
  //   message:
  //     "The Shipping Passport number is not in standard format: No special characters are allowed",
  // })
  @IsString({ message: "The Shipping passport number should be string." })
  @IsNotEmpty({
    message:
      "The Shipping Passport number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.NON_MALAY_INDIVIDUAL ||
      (value !== null && value !== undefined && value !== ""),
  )
  @Transform(({ value }) => (value === undefined ? '' : value))

  passportNumber: string;

  // Army number
  @ApiProperty({example: ""})
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @MaxLength(12, {
    message: "Shipping Army number length must be a maximum 12",
  })
  // @Matches(DTORegExp.ONLY_NUMBER.regex, {
  //   message:
  //     "The Shipping Army number is not in standard format: No special characters are allowed",
  // })
  @IsString({ message: "The Shipping Army number should be string." })
  @IsNotEmpty({
    message: "The Shipping Army number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.ARMY ||
      (value !== null && value !== undefined && value !== ""),
  )
  @Transform(({ value }) => (value === undefined ? '' : value))

  armyNumber: string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @MaxLength(14, {
    message:
      "Shipping TIN is not in standard format. The field must be at most 14 characters long",
  })
  // @Matches(DTORegExp.BOTH_LETTER_AND_DIGIT.regex, {
  //   message: DTORegExp.BOTH_LETTER_AND_DIGIT.message(
  //     "Shipping TIN is not in standard format. Only numbers and alphabets are allowed.",
  //   ),
  // })
  @IsString({
    message: "Shipping TIN is not in standard format.",
  })
  @ValidateIf((o) => o.tin == null)
  tin: string;


  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @MaxLength(300, {
    message: "Shipment ID must be at most 300 characters long.",
  })
  @IsString({ message: "Shipment ID must be a string." })
  shipmentId: string;

  @ApiProperty()
  @IsOptional()
  shipmentFreightAllowanceChargeIndicator: boolean;

  @ApiProperty()
  @IsOptional()
  @IsNumber({}, { message: "Shipment Allowance Charge Amount must be a number" })
  shipmentAllowanceChargeAmount: number;

  @ApiProperty()
  @IsOptional()
  @MaxLength(300, {
    message: "Shipment Allowance Charge Reason must be at most 300 characters long.",
  })
  @IsString({ message: "Shipment Allowance Charge Reason must be a string." })
  shipmentAllowanceChargeReason: string;

  // Address is optional
  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
 // @Validate(IsNotNAConstraint)
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `${args.targetName.replace('Dto', '')} Address Line 1 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 1 length must be at most 150.` })
  // @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 1 must be string` })
  @Transform(({ value }) => (value === undefined ? '' : value))

  addressLine1: string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `${args.targetName.replace('Dto', '')} Address Line 2 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 2 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 2 must be string` })
  @Transform(({ value }) => (value === undefined ? '' : value))
  addressLine2: string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `${args.targetName.replace('Dto', '')} Address Line 3 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 3 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 3 must be string` })
  @Transform(({ value }) => (value === undefined ? '' : value))
  addressLine3: string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @ValidateIf((o) => (o.city !== undefined && o.city !== ''))
  @Validate(IsNotNAConstraint)
  // @Validate(CustomCityFormat, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City does not follow the standard code: Only Letters and whitespaces are allowed`, })
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City is required` })
  @MaxLength(50, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City must be string` })
  @Trim()
  @Transform(({ value }) => (value === undefined ? '' : value))

  city: string;

  @ApiProperty({ example: "25150" })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  // @Validate(CustomPostCodeLength, [1, 50])
  // @Validate(CustomPostCodeFormat, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post Code does not follow the standard code: only numbers allowed`, })
  // @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code is required` })
  // @Validate(IsNotNAConstraint)
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code must be string` })
  @Transform(({ value }) => (value === undefined ? '' : value))

  postCode: string;


  @ApiProperty({ example: "14" })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  //@Validate(IsNotNAConstraint)
  // @Matches(DTORegExp.ONLY_NUMBER.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.ONLY_NUMBER.message(`${args.targetName.replace('Dto', '')} State`),
  // })
  @MaxLength(50, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} State length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} State must be string` })
  @Transform(({ value }) => (value === undefined ? '' : value))

  state: string;

  @ApiProperty({ example: "MYS" })
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  //@Validate(IsNotNAConstraint)
  // @Matches(DTORegExp.ONLY_LETTERS.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.ONLY_LETTERS.message(`${args.targetName.replace('Dto', '')} Country`),
  // })
  @MaxLength(3, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} country length must be at most 3 like MYS`, })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} country must be string.` })
  @Transform(({ value }) => (value === undefined ? '' : value))

  country: string;
}
