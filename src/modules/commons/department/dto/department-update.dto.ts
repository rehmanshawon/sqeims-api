import { DepartmentDto } from "./department.dto";
import { PartialType } from "@nestjs/mapped-types";

export class DepartmentUpdateDto extends PartialType(DepartmentDto) {}

// export class DepartmentUpdateDto {
//   @ApiProperty()
//   @IsNotEmpty({ message: "Please enter a entity name" })
//   @Matches(DTORegExp.COM_LETTERS_AND_NUMBERS_NOT_ONLY_NUMBER.regex, {
//     message: DTORegExp.COM_LETTERS_AND_NUMBERS_NOT_ONLY_NUMBER.message(
//       "The entity name is not aligned with the standard format",
//     ),
//   })
//   @MaxLength(300, {
//     message:
//       "The entity name is not aligned with the standard format. Length must be at most 300.",
//   })
//   @IsString({
//     message:
//       "The entity name is not aligned with the standard format. The field must be string.",
//   })
//   name: string;

//   @ApiProperty()
//   @IsNotEmpty({ message: "Please enter a email address" })
//   @MaxLength(300, {
//     message:
//       "The entity email is not aligned with the standard format. Length must be at most 300.",
//   })
//   @IsEmail(
//     { ignore_max_length: true },
//     {
//       message:
//         "The entity email is not aligned with the standard format. Must be a valid email.",
//     },
//   )
//   email: string;


//   @ApiProperty()
//   @IsNotEmpty({ message: "Please enter a companyCode" })
//   @MaxLength(200, {
//     message:
//       "The entity companyCode is not aligned with the standard format. Length must be at most 200.",
//   })
//   companyCode: string;



//   @ApiProperty()
//   @IsString()
//   @ValidateIf(
//     (o, value) =>
//       value !== null && value !== undefined && value !== "" && value !== "NA",
//   )
//   phone: string;

//   @ApiProperty()
//   @IsNotEmpty({ message: "Please enter a TIN number" })
//   @MaxLength(13, {
//     message:
//       "The TIN is not in standard format. The field must be at most 13 characters long",
//   })
//   @Matches(DTORegExp.BOTH_LETTER_AND_DIGIT.regex, {
//     message: DTORegExp.BOTH_LETTER_AND_DIGIT.message(
//       "The TIN is not in standard format",
//     ),
//   })
//   @IsString({
//     message:
//       "The  TIN is not in standard format. The field must be string.",
//   })
//   TIN: string;

//   @ApiPropertyOptional({ required: false })
//   @IsNotEmpty({ message: "Please enter a sst registration number" })
//   @Length(0, 35, {
//     message:
//       "The SST registration number does not follow the standard format. Length must be at most 35 characters long.",
//   })
//   @Matches(DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SEMICOLON.regex, {
//     message: DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SEMICOLON.message(
//       "The SST registration number does not follow the standard format",
//     ),
//   })
//   @IsString({
//     message:
//       "The SST registration number does not follow the standard format. The field must be string.",
//   })
//   sstRegNo: string;

//   @ApiPropertyOptional({ required: false })
//   @IsOptional({
//     message: "Please enter a tourism tax registration number",
//   })
//   @IsString()
//   ttRegNo: string;

//   @ApiPropertyOptional({ required: false })
//   @IsOptional()
//   @MaxLength(50, {
//     message: "Bank Account is not in standard format.",
//   })
//   @IsString({ message: "Bank Account is not in standard format." })
//   @Matches(DTORegExp.ONLY_NUMBER_AND_HYPHEN.regex, {
//     message: "Bank Account is not in standard format.",
//   })
//   bankAccNo: string;

//   @ApiPropertyOptional({ required: false })
//   @IsOptional({ message: "Please enter a website address" })
//   @IsString()
//   website: string;

//   // @ApiProperty()
//   // @IsNotEmpty({ message: "Please enter a address" })
//   // @MaxLength(300, { message: "Address length must be at most 300." })
//   // @Matches(DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.regex, {
//   //   message: DTORegExp.BOTH_LETTER_DIGIT_HYPHEN_SPACE_AND_COMMA.message(
//   //     "Address is not aligned with the standard format",
//   //   ),
//   // })
//   // @IsString({ message: "Address must be string" })
//   // officeAddress: string;

//   @ApiProperty({ example: "Plaza Sentral" })
//   @Validate(IsNotNAConstraint)
//   @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 1 length must be at most 150.` })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 1 must be string` })
//   @IsNotEmpty({ message: (args: ValidationArguments) => `Please enter ${args.targetName.replace('Dto', '')} address line 1` })
//   addressLine1: string;

//   @ApiProperty({ example: "Apt 101" })
//   @IsOptional()
//   @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 2 length must be at most 150.` })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 2 must be string` })
//   addressLine2: string;

//   @ApiProperty({ example: "Building 1" })
//   @IsOptional()
//   @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 3 length must be at most 150.` })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Address line 3 must be string` })
//   addressLine3: string;

//   @ApiProperty({ example: "25150" })
//   @IsOptional()
//   @Validate(CustomPostCodeLength, [1, 50])
//   @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code is required` })
//   @Validate(IsNotNAConstraint)
//   @MaxLength(150, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code length must be at most 50.` })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} Post code must be string` })
//   postCode: string;

//   @ApiProperty({ example: "Kuantan" })
//   @IsOptional()
//   @Validate(PartyCountryValidation, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City is required` })
//   @Validate(IsNotNAConstraint)
//   @MaxLength(50, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City length must be at most 50.` })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} City must be string` })
//   @Trim()
//   city: string;

//   @ApiProperty({ example: "14" })
//   @IsOptional()
//   @Validate(IsNotNAConstraint)
//   @MaxLength(50, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} State length must be at most 50.` })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} State must be string` })
//   state: string;

//   @ApiProperty({ example: "MYS" })
//   @IsOptional()
//   @Validate(IsNotNAConstraint)
//   @Matches(DTORegExp.ONLY_LETTERS.regex, {
//     message: (args: ValidationArguments) => DTORegExp.ONLY_LETTERS.message(`${args.targetName.replace('Dto', '')} Country`),
//   })
//   @MaxLength(3, { message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} country length must be at most 3 like MYS`, })
//   @IsString({ message: (args: ValidationArguments) => `${args.targetName.replace('Dto', '')} country must be string.` })
//   country: string;

//   @ApiProperty()
//   @IsOptional({ message: "The Issuer's Digital Signature is missed." })
//   // @MaxLength(350, {
//   //   message: "The Issuer's Digital Signature is not in standard format.",
//   // })
//   issuerDigitalSignature: string;

//   // @ApiProperty()
//   // @IsOptional({ message: "The Issuer's Private Key is missed." })
//   // @MaxLength(3500, {
//   //   message: "The Issuer's Private Key is not in standard format.",
//   // })
//   // issuerPrivateKey: string;

//   @ApiProperty()
//   @IsNotEmpty({ message: "Please enter entity status" })
//   status: boolean;

//   @ApiPropertyOptional({ type: "string", format: "binary", required: true })
//   @ValidateIf((obj) => obj.hasOwnProperty("resource"))
//   @IsOptional({
//     message:
//       "Please upload the digital signature image, accepted file format pdf|jpg|jpeg|png only",
//   })
//   resource: Express.Multer.File;

//   @ApiProperty({ type: "enum", enum: TemplateCodeEnum, required: false })
//   @Transform(({ value }) => (value === '' ? undefined : value))
//   @IsOptional()
//   @Matches(DTORegExp.NO_SPECIAL_CHARACTERS.regex, {
//     message: DTORegExp.NO_SPECIAL_CHARACTERS.message("TemplateCodeEnum"),
//   })
//   @IsEnum(TemplateCodeEnum, {
//     message: "TemplateCodeEnum must be one of " +
//         allTemplateCodeEnums().map((key) => TemplateCodeEnum[key]).join(", "),
//   })
//   templateCode: TemplateCodeEnum;
// }
