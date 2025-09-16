import { ApiProperty } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  IsEnum,
  Matches,
  Length,
  MaxLength,
  IsEmail,
  ValidateIf,
  Validate,
  ValidationArguments,
} from "class-validator";
import { DTORegExp } from "src/common/validators/dtoValidator";
import { PartyIdentificationType } from "src/common/constants/party-type";
import { NameValidation } from "../validator/nameLength.validator";
import { CustomPostCodeLength } from "../validator/customPostCodeLength.validator";
import { PartyCountryValidation } from "../validator/partyCountry.validator";
import { CustomCityFormat } from "../validator/customCityFormat.validator";
import { Trim } from "src/common/decorators/transforms.decorator";
export class BuyerDto {
  @ApiProperty({ example: "Aman SDN BHD" })
  @Validate(NameValidation, { message: "The buyers's name is not aligned with the standard format. Length must be at most 300."})
  // @Matches(DTORegExp.ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND.regex, {
  //   message: DTORegExp.ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND.message(
  //     "The buyer's name is not aligned with the standard format",
  //   ),
  // })
  @IsString({
    message:
      "The buyer's name is not aligned with the standard format. The field must be string.",
  })
  @IsNotEmpty({ message: "Please enter buyer's name." })
  name: string;

   // @ApiProperty({ type: "enum", enum: PartyType })
  // @IsEnum(PartyType, {
  //   message:
  //     "party type must be one of business or malay-individual or non-malay-individual",
  // })
  // @IsNotEmpty({ message: "Please enter party type" })
  // type: PartyType;

  

  @ApiProperty({ type: "enum", enum: PartyIdentificationType })
  @IsEnum(PartyIdentificationType, {
    message:
      "Buyer party identification type must be one of registrationNo, mykadIdNo, passportNumber, armyNumber",
  })
 // @IsNotEmpty({ message: "Please enter Buyer party identification type" })
  partyIdentificationType: PartyIdentificationType;


  @ApiProperty({ example: "197701004770" })
  @MaxLength(20, {
    message: "Buyer Registration number length must be a maximum 20",
  })
  @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
    message: DTORegExp.ONLY_HYPHEN_OR_NA.message(
      "The Buyer`s Registration number is not in standard format",
    ),
  })
  @IsString({ message: "The Buyer`s Registration number should be string." })
  @IsOptional()
  registrationNo: string;

  @ApiProperty({ example: "020202017653" })
  @MaxLength(12, {
    message: "Buyer Mykad Identification number length must be a maximum 12",
  })
  @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
    message:
      "The Buyer's Mykad Identification number is not in standard format: No special characters are allowed",
  })
  @IsString({
    message: "The Buyer's Mykad Identification number should be string.",
  })
  @IsNotEmpty({
    message:
      "The Buyer's Mykad Identification number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.MALAY_INDIVIDUAL ||
      (value !== null && value !== undefined && value !== ""),
  )
  mykadIdNo: string;

  @ApiProperty({ example: "" })
  @MaxLength(12, {
    message: "Buyer Passport number length must be a maximum 12",
  })
  @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
    message:
      "The Buyer's Passport number is not in standard format: No special characters are allowed",
  })
  @IsString({ message: "The Buyer's passport number should be string." })
  @IsNotEmpty({
    message:
      "The Buyer's Passport number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.NON_MALAY_INDIVIDUAL ||
      (value !== null && value !== undefined && value !== ""),
  )
  passportNumber: string;


  // Army number
  @ApiProperty({ example: "" })
  @MaxLength(12, {
    message: "Buyer Army number length must be a maximum 12",
  })
  @Matches(DTORegExp.ONLY_NUMBER.regex, {
    message:
      "The Buyer's Army number is not in standard format: No special characters are allowed",
  })
  @IsString({ message: "The Buyer's Army number should be string." })
  @IsNotEmpty({
    message: "The Buyer's Army number is not in standard format:required",
  })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.ARMY ||
      (value !== null && value !== undefined && value !== ""),
  )
  armyNumber: string;

  @ApiProperty({ example: "NA" })
  @Length(0, 35, {
    message:
      "The Buyer's SST registration number does not follow the standard format. Length must be at most 35 characters long.",
  })
  // @Matches(DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SEMICOLON.regex, {
  //   message: DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SEMICOLON.message(
  //     "The Buyer's' SST registration number does not follow the standard format",
  //   ),
  // })
  @IsString({
    message:
      "The Buyer's SST registration number does not follow the standard format. The field must be string.",
  })
  @ValidateIf(
    (o, value) =>
      value !== null && value !== undefined && value !== "" && value !== "NA",
  )
  sstRegistrationNumber: string;

  @ApiProperty({ example: "C887089060" })
  @MaxLength(14, {
    message:
      "The Buyer's TIN is not in standard format. The field must be at most 14 characters long",
  })
  @Matches(DTORegExp.BOTH_LETTER_AND_DIGIT.regex, {
    message: DTORegExp.BOTH_LETTER_AND_DIGIT.message(
      "The Buyer's TIN is not in standard format",
    ),
  })
  @IsString({
    message:
      "The Buyer's TIN is not in standard format. The field must be string.",
  })
  @ValidateIf((o) => o.tin !== undefined && o.tin !== "")
  @ValidateIf((o) => o.tin == null)
  @IsOptional()
  tin: string;

  @ApiProperty({ example: "ps23@gmail.com" })
  @MaxLength(300, {
    message:
      "The buyer's email is not aligned with the standard format. Length must be at most 300.",
  })
  // @IsEmail(
  //   { ignore_max_length: true },
  //   {
  //     message:
  //       "The buyer's email is not aligned with the standard format. Must be a valid email.",
  //   },
  // )
  @IsOptional()
  // @IsNotEmpty({ message: "Please enter buyer's email." })
  // @ValidateIf(
  //   (o, value) =>
  //     value !== null && value !== undefined && value !== "" && value !== "NA",
  // )
  email: string;

  @ApiProperty({ example: "0123456789" })
  @IsString({ message: "Contact number should be string." })
  // @IsNotEmpty({ message: "Please enter contact no" })
  // @Matches(DTORegExp.ONLY_NUMBER_OR_NA.regex, {
  //   message: "The Buyer number is not aligned with the standard format.",
  // })
  contactNumber: string;

  // @ApiProperty({ type: "enum", enum: PartyType, example: "business" })
  // @IsEnum(PartyType, {
  //   message:
  //     "party type must be one of business or malay-individual or non-malay-individual",
  // })
  // @IsNotEmpty({ message: "Please enter party type" })
  // type: PartyType;
  // address for buyer

  @ApiProperty()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `${args.targetName.replace('Dto', '')} Address Line 1 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 1 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 1 must be string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter ${args.targetName.replace('Dto', '')} address line 1` })
  addressLine1: string;

  @ApiProperty()
  @IsOptional()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `${args.targetName.replace('Dto', '')} Address Line 2 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 2 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 2 must be string` })
  addressLine2: string;

  @ApiProperty()
  @IsOptional()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `${args.targetName.replace('Dto', '')} Address Line 3 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 3 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 3 must be string` })
  addressLine3: string;

  @ApiProperty()
  @Validate(CustomPostCodeLength, [1, 50])
  // @Validate(CustomPostCodeFormat, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post Code does not follow the standard code: only numbers allowed`, })
  @Matches(DTORegExp.ONLY_NUMBER.regex, {
    message: (args: ValidationArguments) => DTORegExp.ONLY_NUMBER.message(
      `${args.targetName.replace('Dto', '')} Post Code does not follow the standard code: only numbers allowed`,
    ),
  })
  @ValidateIf((o) => o.postCode !== undefined && o.postCode !== "")
  @ValidateIf((o) => o.postCode == null)
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code is required` })
  @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code must be string` })
  @IsOptional()
  postCode: string;

  @ApiProperty()
  // @Validate(CustomCityFormat, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City does not follow the standard code: Only Letters and whitespaces are allowed`, })
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City is required` })
  @MaxLength(50, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City must be string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter ${args.targetName.replace('Dto', '')} city name` })
  @Trim()
  city: string;

  @ApiProperty()
  @Matches(DTORegExp.ONLY_NUMBER.regex, {
    message: (args: ValidationArguments) => DTORegExp.ONLY_NUMBER.message(`${args.targetName.replace('Dto', '')} State`),
  })
  @ValidateIf((o) => o.state !== undefined && o.state !== "")
  @ValidateIf((o) => o.state == null)
  @MaxLength(50, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} State length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} State must be string` })
  state: string;

  @ApiProperty()
  @Matches(DTORegExp.ONLY_LETTERS.regex, {
    message: (args: ValidationArguments) => DTORegExp.ONLY_LETTERS.message(`${args.targetName.replace('Dto', '')} Country`),
  })
  @MaxLength(3, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} country length must be at most 3 like MYS`, })
  @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} country must be string.` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter ${args.targetName.replace('Dto', '')} country.` })
  country: string;
}
