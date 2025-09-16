import { ApiProperty } from "@nestjs/swagger";
import {
  IsString,
  IsNotEmpty,
  IsEnum,
  Matches,
  Length,
  MaxLength,
  ValidateIf,
  Validate,
  IsOptional,
  ValidationArguments,
} from "class-validator";
import { DTORegExp } from "src/common/validators/dtoValidator";
import { PartyIdentificationType } from "src/common/constants/party-type";
import { NameValidation } from "../validator/nameLength.validator";
import { Trim } from "src/common/decorators/transforms.decorator";
import { CustomPostCodeLength } from "../validator/customPostCodeLength.validator";
import { IsNotNAConstraint } from "../validator/notNAConstraint.validator";
import { PartyCountryValidation } from "../validator/partyCountry.validator";
import { Transform } from "class-transformer";

export class SupplierDto{
  @ApiProperty({ example: "Aman Pandey" })
  @IsNotEmpty({ message: "Please enter supplier's name." })
  @IsString({
    message:
      "The supplier's name is not aligned with the standard format. The field must be string.",
  })
  @Validate(NameValidation, { message: "The supplier's name is not aligned with the standard format. Length must be at most 300." })
  // @Matches(DTORegExp.ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND.regex, {
  //   message: DTORegExp.ONLY_LETTERS_NUMBERS_SPACE_FULL_STOP_COMMA_PARENTHESES_AND_AMPERSAND.message(
  //     "The supplier's name is not aligned with the standard format",
  //   ),
  // })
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
      "Supplier party Identification type must be one of registrationNo, mykadIdNo, passportNumber, armyNumber",
  })
  // @IsNotEmpty({ message: "Please enter Supplier party identification type" })
  partyIdentificationType: PartyIdentificationType;

  @ApiProperty()
  // @IsString({ message: "The Supplier's Registration number should be string." })
  // @MaxLength(12, {
  //   message: "Supplier Registration number length must be a maximum 12",
  // })
  // @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
  //   message: DTORegExp.ONLY_HYPHEN_OR_NA.message(
  //     "The Supplier`s Registration number is not in standard format",
  //   ),
  // })
  @IsString({ 
    message: "The Supplier`s Registration number should be string." 
  })
  // @IsNotEmpty({
  //   message:
  //     "The Supplier`s Registration number is not in standard format:required",
  // })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.BUSINESS ||
      (value !== null && value !== undefined && value !== ""),
  )
  registrationNo: string;

  @ApiProperty({ example: "S88448484" })
  // @MaxLength(12, {
  //   message: "Supplier Mykad Identification number length must be a maximum 12",
  // })
  // @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
  //   message:
  //     "The Supplier`s Mykad Identification number is not in standard format: No special characters are allowed",
  // })
  @IsString({
    message: "The Supplier`s Mykad Identification number should be string.",
  })
  // @IsNotEmpty({
  //   message:
  //     "The Supplier`s Mykad Identification number is not in standard format:required",
  // })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.MALAY_INDIVIDUAL ||
      (value !== null && value !== undefined && value !== ""),
  )
  mykadIdNo: string;

  @ApiProperty({ example: "" })
  // @MaxLength(12, {
  //   message: "Supplier Passport number length must be a maximum 12",
  // })
  // @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
  //   message:
  //     "The Supplier`s Passport number is not in standard format: No special characters are allowed",
  // })
  @IsString({ message: "The Supplier`s passport number should be string." })
  // @IsNotEmpty({
  //   message:
  //     "The Supplier`s Passport number is not in standard format:required",
  // })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.NON_MALAY_INDIVIDUAL ||
      (value !== null && value !== undefined && value !== ""),
  )
  passportNumber: string;

  // Army number
  @ApiProperty({ example: "" })
  // @MaxLength(12, {
  //   message: "Supplier Army number length must be a maximum 12",
  // })
  // @Matches(DTORegExp.ONLY_NUMBER.regex, {
  //   message:
  //     "The Supplier`s Army number is not in standard format: No special characters are allowed",
  // })
  @IsString({ message: "The Supplier`s Army number should be string." })
  // @IsNotEmpty({
  //   message: "The Supplier`s Army number is not in standard format:required",
  // })
  @ValidateIf(
    (o, value) =>
      o.partyIdentificationType === PartyIdentificationType.ARMY ||
      (value !== null && value !== undefined && value !== ""),
  )
  armyNumber: string;

  @ApiProperty({ example: "SST98273927" })
  @Length(0, 35, {
    message:
      "The Supplier's SST registration number does not follow the standard format. Length must be at most 35 characters long.",
  })
  @Matches(DTORegExp.ONLY_HYPHEN_OR_NA.regex, {
    message: DTORegExp.ONLY_HYPHEN_OR_NA.message(
      "The Supplier's' SST registration number does not follow the standard format",
    ),
  })
  @IsString({
    message:
      "The Supplier's SST registration number does not follow the standard format. The field must be string.",
  })
  @ValidateIf(
    (o, value) => value !== null && value !== undefined && value !== "",
  )
  sstRegistrationNumber: string;

  @ApiProperty({ example: "C887089060" })
  // @IsNotEmpty({ message: "The Supplier's TIN is not in standard format" })
  // @MaxLength(14, {
  //   message:
  //     "The Supplier's TIN is not in standard format. The field must be at most 14 characters long",
  // })
  // @Matches(DTORegExp.BOTH_LETTER_AND_DIGIT.regex, {
  //   message: DTORegExp.BOTH_LETTER_AND_DIGIT.message(
  //     "The Supplier's TIN is not in standard format",
  //   ),
  // })
  @IsString({
    message:
      "The Supplier's TIN is not in standard format. The field must be string.",
  })
  // @ValidateIf((o) => o.tin !== null && o.tin !== undefined && o.tin !== "")
  @ValidateIf((o) => o.tin == null)
  tin: string;

  @ApiProperty({ example: "" })
  @Length(0, 17, {
    message:
      "The Supplier's Tourism Tax Registration Number is not in standard format. Length must be at most 17 characters long.",
  })
  @Matches(DTORegExp.ONLY_NUMBER_AND_HYPHEN.regex, {
    message: DTORegExp.ONLY_NUMBER_AND_HYPHEN.message(
      "The Supplier's Tourism Tax Registration Number is not in standard format",
    ),
  })
  @IsString({
    message:
      "The Supplier's Tourism Tax Registration Number is not in standard format. The field must be string.",
  })
  @ValidateIf(
    (o, value) => value !== null && value !== undefined && value !== "",
  )
  tourismTaxRegistrationNumber: string;

  @ApiProperty({ example: "umob@gmail.com" })
  @MaxLength(300, {
    message:
      "The Supplier's email is not aligned with the standard format. Length must be at most 300.",
  })
  @Matches(DTORegExp.EMAIL_OR_NA.regex, {
    message: DTORegExp.EMAIL_OR_NA.message("The Supplier's email"),
  })
  @ValidateIf(
    (o, value) =>
      (value !== null && value !== undefined && value !== "") || value === "NA",
  )
  @IsNotEmpty({ message: "Please enter Supplier's email." })
  email: string;

  @ApiProperty({ example: "+60123456789" })
  @IsString({ message: "Contact number should be string." })
 // @IsNotEmpty({ message: "Please enter contact no" })
  // @Matches(DTORegExp.ONLY_NUMBER_OR_NA.regex, {
  //   message: "The supplier number is not aligned with the standard format.",
  // })
  contactNumber: string;


  @ApiProperty({ example: "47413" })
  @Length(5, 5, {
    message:
      "The MSIC Code does not follow the standard code, length must be 5 characters long",
  })
  @Matches(DTORegExp.ONLY_NUMBER.regex, {
    message: DTORegExp.ONLY_NUMBER.message(
      "The MSIC Code does not follow the standard code",
    ),
  })
  @IsString({ message: "Supplier's msic code should be string." })
  @ValidateIf(
    (o, value) => value !== null && value !== undefined && value !== "",
  )
  msicCode: string;

  @ApiProperty({ example: "Telecommunication equipment" })
  @MaxLength(300)
  @IsString({
    message: "Supplier's business activity description should be string.",
  })
  @ValidateIf(
    (o, value) => value !== null && value !== undefined && value !== "",
  )
  businessActivityDescription: string;

  @ApiProperty()
  @MaxLength(300)
  @IsString({
    message: "Supplier's additional account id should be string.",
  })
  @ValidateIf(
    (o, value) => value !== null && value !== undefined && value !== "",
  )
  additionalAccountID: string

  @ApiProperty()
  @MaxLength(300)
  @IsString({
    message: "Supplier's additional account name should be string.",
  })
  @ValidateIf(
    (o, value) => value !== null && value !== undefined && value !== "",
  )
  additionalAccountName: string

  @ApiProperty({example: "Plaza Sentral" })
  // @Validate(IsNotNAConstraint)
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `Supplier's Address Line 1 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `Supplier's Address line 1 length must be at most 150.`})
  @IsString({ message: (args: ValidationArguments) => `Supplier's Address line 1 must be string` })
  @IsNotEmpty({ message:  (args: ValidationArguments) => `Please enter Supplier's address line 1` })
  addressLine1: string;

  @ApiProperty({ example: "Level 08" })
  @IsOptional()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `Supplier's Address Line 2 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `Supplier's Address line 2 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `Supplier's Address line 2 must be string` })
  addressLine2: string;

  @ApiProperty({ example: "Building 1" })
  @IsOptional()
  // @Matches(DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
  //     `Supplier's Address Line 3 is not aligned with the standard format`,
  //   ),
  // })
  @MaxLength(150, { message: (args: ValidationArguments) => `Supplier's Address line 3 length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `Supplier's Address line 3 must be string` })
  addressLine3: string;

  @ApiProperty({ example: "25150" })
  @IsOptional()
  // @Validate(CustomPostCodeLength, [1, 50])
  // @Validate(CustomPostCodeFormat, { message: (args: ValidationArguments) => `Supplier's Post Code does not follow the standard code: only numbers allowed`,})
  // @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `Supplier's Post code is required` })
  // @Validate(IsNotNAConstraint)
  @MaxLength(150, { message: (args: ValidationArguments) => `Supplier's Post code length must be at most 150.` })
  // @IsString({ message: (args: ValidationArguments) => `Supplier's Post code must be string` })
  // @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Supplier's post code` })
  postCode: string;

  @ApiProperty({ example: "Kuantan" })
  // @Validate(CustomCityFormat, { message:  (args: ValidationArguments) => `Supplier's City does not follow the standard code: Only Letters and whitespaces are allowed`,})
  @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `Supplier's City is required` })
  // @Validate(IsNotNAConstraint)
  @MaxLength(150, { message: (args: ValidationArguments) => `Supplier's City length must be at most 150.` })
  @IsString({ message: (args: ValidationArguments) => `Supplier's City must be string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Supplier's city name` })
  @Trim()
  city: string;

  @ApiProperty({ example: "14" })
  @Validate(IsNotNAConstraint)
  // @Matches(DTORegExp.ONLY_NUMBER.regex, {
  //   message: (args: ValidationArguments) => DTORegExp.ONLY_NUMBER.message(`Supplier's State`),
  // })
  @MaxLength(50, { message: (args: ValidationArguments) => `Supplier's State length must be at most 50.` })
  @IsString({ message: (args: ValidationArguments) => `Supplier's State must be string` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Supplier's state` })
  state: string;

  @ApiProperty({ example: "MYS" })
  @Validate(IsNotNAConstraint)
  @Matches(DTORegExp.ONLY_LETTERS.regex, {
    message: (args: ValidationArguments) => DTORegExp.ONLY_LETTERS.message(`Supplier's Country`),
  })
  @MaxLength(3, { message: (args: ValidationArguments) => `Supplier's country length must be at most 3 like MYS`, })
  @IsString({ message: (args: ValidationArguments) => `Supplier's country must be string.` })
  @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter Supplier's country.` })
  country: string;
}
