import { ApiProperty } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  MaxLength,
  Matches,
  Validate,
  Min,
  ValidateNested,
  IsArray,
  isArray,
} from "class-validator";
import { TransformValidNumStringToDecimal } from "src/common/decorators/transforms.decorator";
import { IsValidLineTaxAmount } from "../validator/invoice-details/line-tax.validator";
import { NumberMaxLength } from "../validator/numberMaxLengthValidator";
import { LineChargeValidator } from "../validator/invoice-details/line-charge.validator";
import { IsLineSubTotalValid } from "../validator/invoice-details/lineSubTotal.validator";
import { IsLineTotalExcludingTaxValidator } from "../validator/invoice-details/IsLineTotalExcludingTax.validator";
import { TaxTypeValidator } from "../validator/tax-type.validator";
import { Transform, Type } from "class-transformer";
import { IsLineItemTotalDiscountValid } from "../validator/invoice-details/line-total-discount.validator";
import { IsValidDiscountRate } from "../validator/discountRate.validator";
import { IsValidLineTaxType } from "../validator/invoice-details/line-tax-type.validator";
import { DTORegExp } from "src/common/validators/dtoValidator";


export class LineTaxDto {
  @ApiProperty()
  @IsOptional()
  @IsString({
    message:
      "The Tax Type is not aligned with the standard format. The field must be string",
  })
  // @Validate(TaxTypeValidator, {
  //   message: "The Tax Type is not aligned with the standard format.",
  // })
  taxType: string;

  @ApiProperty()
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        "The Line Tax Amount is not standard. It should have max 2 decimal places.",
    },
  )
  // @Min(0, {
  //   message:
  //     "The Line Tax amount is not standard. The value cannot be negative",
  // })
  @Validate(NumberMaxLength, [18], {
    message: "The Line Tax Amount is not standard. Max length should be 31.",
  })
  amount: number;

  @ApiProperty()
  @TransformValidNumStringToDecimal()
  @IsOptional()
  rate: number;

  @ApiProperty()
  @IsOptional({ message: "Please enter a Scheme ID" })
  @MaxLength(50, { message: "The Scheme ID length must be at most 50.", })
  @IsString({ message: "The Scheme ID should be string." })
  taxScheme: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a Scheme ID" })
  @MaxLength(50, { message: "The Scheme ID length must be at most 50.", })
  @IsString({ message: "The Scheme ID should be string." })
  taxSchemeID: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a Scheme Agency ID" })
  @MaxLength(50, { message: "The Scheme Agency ID length must be at most 50.", })
  @IsString({ message: "The Scheme Agency ID should be string." })
  taxSchemeAgencyID: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a reason of tax" })
  @IsString()
  @Matches(DTORegExp.ONLY_HYPHEN.regex, {
    message: DTORegExp.ONLY_HYPHEN.message("Reason of tax"),
  })
  reason: string;
}

export class LineChargeDto {
  @ApiProperty()
  @TransformValidNumStringToDecimal()
  @IsOptional({ message: "Please enter a charge/fee rate" })
  rate: number;

  @ApiProperty()
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: "The charge/fee amount should be a number." },
  )
  @Min(0, { message: "The charge/fee amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The charge/fee amount is not in standard format. length is over 31",
  })
  amount: number;

  @ApiProperty()
  @IsOptional({ message: "Please enter a reason of charge" })
  @IsString()
  @Matches(DTORegExp.ONLY_HYPHEN.regex, {
    message: DTORegExp.ONLY_HYPHEN.message("Reason of charge"),
  })
  reason: string;
}

export class TotalDiscountDto {
  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    { message: "The discount amount should be a number." },
  )
  @Min(0, { message: "The discount amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The discount amount is not in standard format. length is over 31",
  })
  discountAmount: number;

  @ApiProperty()
  @TransformValidNumStringToDecimal()
  @IsOptional({ message: "Please enter discount rate" })
  @IsValidDiscountRate()
  discountRate: number;

  @ApiProperty()
  @IsOptional({ message: "Please enter a reason of discount" })
  @IsString()
  @Matches(DTORegExp.ONLY_HYPHEN.regex, {
    message: DTORegExp.ONLY_HYPHEN.message("Reason of discount"),
  })
  discountReason: string;
}
export class InvoiceDetailsDto {
  @ApiProperty()
  @IsOptional({ message: "Please enter a product tariff code" })
  @Matches(DTORegExp.ONLY_NUMBER_AND_DOT.regex, {
    message: DTORegExp.ONLY_NUMBER_AND_DOT.message("Product tariff code"),
  })
  @MaxLength(12, {
    message: "Product tariff code is not in standard format",
  })
  @IsString()
  productTariffCode: string;

  @ApiProperty()
  @MaxLength(300, {
    message: "The Description of Product length must be at most 300.",
  })
  @IsString({ message: "The Description of Product should be string." })
  @IsNotEmpty({ message: "The Description of Product/Service is missed" })
  productDescription: string;

  @ApiProperty()
  @IsOptional()
  @MaxLength(3, { message: "The Origin of Product length must be at most 3.", })
  @IsString({ message: "The Origin of Product should be string." })
  originCountry: string;

  @ApiProperty()
  @IsNotEmpty({ message: "The quantity is missed" })
  @IsNumber({}, { message: "Product quantity should be a number." })
  // @IsPositive({ message: "The quantity is not in standard format." })
  @Min(0,{message: "The quantity is not in standard format."})
  @Validate(NumberMaxLength, [18], {
    message: "The quantity is not in standard format.",
  })
  quantity: number;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(5, {
    message: "The Measurement of Product must be at most 5.",
  })
  measurement: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a Classification" })
  @Matches(DTORegExp.NO_SPECIAL_CHARACTERS.regex, { message: DTORegExp.NO_SPECIAL_CHARACTERS.message('classification code is not support special characters') })
  @IsString({
    message:
      "The Classification Code is not in standard format. The field must be string.",
  })
  classification: string;

  @ApiProperty({ example: 51554.97 })
  @ApiProperty()
  // @IsPositive({ message: "Unit Price must be a positive number" })
  // @Min(0,{message: "Unit Price can be equal or more than 0"})
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: "Unit price should be a number with max 2 decimal place" },
  )
  @IsNotEmpty({ message: "Please enter a product unit price" })
  unitPrice: number;

  @ApiProperty()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: "The Total Discount Amount should be a number." },
  )
  @Min(0, { message: "The Discount Amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The Total Discount Amount is not in standard format. length is over 31",
  })
  @IsLineItemTotalDiscountValid({
    message: "Total Discount amount and total discount details does not match!",
  })
  totalDiscountAmount: number;

  @ApiProperty({ isArray: true, type: TotalDiscountDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => TotalDiscountDto)
  @IsArray()
  totalDiscountDetails: TotalDiscountDto[];

  @ApiProperty({ example:  51554.97 })
  @Transform(({ value }) => (value == '' ? 0 : value))
  @IsNotEmpty({ message: "The line sub total is missed" })
  @IsNumber(
    // { maxDecimalPlaces: 2 },
    {},
    { message: "The line sub total is not in standard format" },
  )
  @Validate(NumberMaxLength, [18], {
    message: "The Sub Total amount is not standard: max length 18",
  })
  // @IsLineSubTotalValid({ each: true })
  subTotal: number;


  @ApiProperty({ example:  51554.97 })
  @IsOptional({ message: "The line Total Excluding Tax is missed" })
  // @IsNotEmpty({ message: "The line total excluding tax is missed" })
  // @IsNumber(
  //   // { maxDecimalPlaces: 2 },
  //   {},
  //   { message: "The line total excluding tax is not in standard format" },
  // )
  // @Validate(NumberMaxLength, [18], {
  //   message: "The Line Total Excluding tax amount is not standard: max length 18",
  // })
  // @IsLineTotalExcludingTaxValidator({ each: true })
  lineTotalExcludingTax: number;

  @ApiProperty()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsOptional({ message: "The Total Line Fee Charge Amount is missed" })
  @IsNumber(
    // { maxDecimalPlaces: 2 },
    {},
    { message: "The Total Line Fee Charge is not in Number format" },
  )
  @Validate(NumberMaxLength, [18], {
    message:
      "The maximum data length of The Total Line Fee Charge should be 31 characters",
  })
  // @Validate(LineChargeValidator, {
  //   each: true,
  //   message: "The Total Line Fee Charge is not in standard format",
  // })
  totalFeeChargeAmount: number;

  @ApiProperty({ isArray: true, type: LineChargeDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => LineChargeDto)
  @IsArray()
  feeChargeDetails: LineChargeDto[];

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 4 },
    {
      message:
        "The Line Tax Amount is not standard. It should have max 2 decimal places.",
    },
  )
  // @Min(0, {
  //   message:
  //     "The Line Tax amount is not standard. The value cannot be negative",
  // })
  @Validate(NumberMaxLength, [18], {
    message: "The Line Tax Amount is not standard. Max length should be 31.",
  })
  @IsValidLineTaxType()
  // @IsValidLineTaxAmount()
  taxAmount: number;

  @ApiProperty({ isArray: true, type: LineTaxDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => LineTaxDto)
  @IsArray()
  taxAmountDetails: LineTaxDto[];

  @ApiProperty()
  @IsOptional()
  @IsString({
    message:
      "The Tax Type is not aligned with the standard format. The field must be string",
  })
  taxType: string;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        "The Tax Rate is not standard. It should have max 2 decimal places.",
    },
  )
  @Min(0, {
    message:
      "The Tax Rate is not standard. The value cannot be negative",
  })
  @Validate(NumberMaxLength, [18], {
    message: "The Tax Rate is not standard. Max length should be 31.",
  })
  taxRate: number;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: "The discount amount should be a number." },
  )
  @Min(0, { message: "The discount amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The discount amount is not in standard format. length is over 31",
  })
  discountAmount: number;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        "The Discount Rate is not standard. It should have max 2 decimal places.",
    },
  )
  @Min(0, {
    message:
      "The Discount Rate is not standard. The value cannot be negative",
  })
  @Validate(NumberMaxLength, [18], {
    message: "The Discount Rate is not standard. Max length should be 31.",
  })
  discountRate: number;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: "The fee charge amount should be a number." },
  )
  @Min(0, { message: "The fee charge amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The fee charge amount is not in standard format. length is over 31",
  })
  feeChargeAmount: number;

  @ApiProperty()
  @IsOptional()
  @Transform(({ value }) => (value == '' ? 0 : value))
  @TransformValidNumStringToDecimal()
  @IsNumber(
    { maxDecimalPlaces: 2 },
    {
      message:
        "The Fee Charge Rate is not standard. It should have max 2 decimal places.",
    },
  )
  @Min(0, {
    message:
      "The Fee Charge Rate is not standard. The value cannot be negative",
  })
  @Validate(NumberMaxLength, [18], {
    message: "The Fee Charge Rate is not standard. Max length should be 31.",
  })
  feeChargeRate: number;


}