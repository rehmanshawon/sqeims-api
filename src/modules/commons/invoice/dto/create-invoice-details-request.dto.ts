import { AutoMap } from "@nartc/automapper";
import { ApiProperty } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  IsNumber,
  Matches,
  MaxLength,
} from "class-validator";
import { DTORegExp } from "src/common/validators/dtoValidator";

// DTO to send invoice details creation request to IRBM
export class CreateInvoiceDetailsRequestDto {
  @AutoMap()
  @ApiProperty()
  @IsOptional({ message: "Please enter a product tariff code" })
  @Matches(DTORegExp.ONLY_NUMBER_AND_DOT.regex, {
    message: DTORegExp.ONLY_NUMBER_AND_DOT.message("Product tariff code"),
  })
  @MaxLength(12, {
    message: "The Reference Number of Customs is not in standard format",
  })
  @IsString()
  productTariffCode: string;

  @AutoMap()
  @ApiProperty()
  @IsOptional({ message: "Please enter a product description" })
  @IsString()
  productDescription: string;

  @IsOptional()
  @ApiProperty()
  @MaxLength(3, { message: "The Origin of Product length must be at most 3.",})
  @IsString({ message: "The Origin of Product should be string." })
  originCountry : string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a Tax Category" })
  @MaxLength(50, { message: "The Tax Category length must be at most 50.",})
  @IsString({ message: "The Tax Category should be string." })
  taxCategory : string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a Scheme ID" })
  @MaxLength(50, { message: "The Scheme ID length must be at most 50.",})
  @IsString({ message: "The Scheme ID should be string." })
  taxScheme : string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a Scheme Agency ID" })
  @MaxLength(50, { message: "The Scheme Agency ID length must be at most 50.",})
  @IsString({ message: "The Scheme Agency ID should be string." })
  taxSchemeAgencyID : string;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product quantity" })
  @IsNumber()
  quantity: number;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product measurement" })
  @IsString()
  measurement: string;

  @ApiProperty()
  // @IsNotEmpty({ message: "Please enter a HS Code" })
  @IsString()
  hsCode: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a Classification" })
  @IsString()
  classification: string;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product unit price" })
  @IsNumber({ maxDecimalPlaces: 2 })
  unitPrice: number;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a currency" })
  @IsString()
  currency: string;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product discount rate" })
  @IsNumber({ maxDecimalPlaces: 4 })
  discountRate: number;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product discount amount" })
  @IsNumber({ maxDecimalPlaces: 2 })
  discountAmount: number;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter tax type" })
  @IsString()
  taxType: string;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a tax amount" })
  @IsNumber({ maxDecimalPlaces: 2 })
  taxAmount: number;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product tax rate" })
  @IsNumber({ maxDecimalPlaces: 4 })
  taxRate: number;

  @AutoMap()
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter a product amount exempted tax" })
  @IsNumber({ maxDecimalPlaces: 2 })
  amountExemptedTax: number;

  @AutoMap()
  @ApiProperty()
  @IsOptional({ message: "Please enter a product details of tax exemtion" })
  @IsString()
  @Matches(DTORegExp.ONLY_HYPHEN.regex, {
    message: DTORegExp.ONLY_HYPHEN.message("Details of Tax Exemption"),
  })
  detailsOfTaxExemtion: string;

  @AutoMap()
  @ApiProperty()
  // @IsNotEmpty({ message: "Please enter a product sub total" })
  @IsNumber({ maxDecimalPlaces: 2 })
  subTotal: number;
}
