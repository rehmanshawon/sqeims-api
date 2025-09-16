import { ApiProperty } from "@nestjs/swagger";
import { Transform, Type } from "class-transformer";
import {
  IsOptional,
  IsString,
  IsNotEmpty,
  ValidateIf,
  IsEnum,
  IsNumber,
  ValidateNested,
  Validate,
  Matches,
  ArrayNotEmpty,
  MaxLength,
  Length,
  IsObject,
  IsDecimal,
  IsPositive,
  Min,
  IsBoolean,
} from "class-validator";
import { InvoiceDetailsDto } from "./invoice-details.dto";
import { SupplierDto } from "./supplier.dto";
import { BuyerDto } from "./buyer.dto";
import { IinvoiceDto } from "./base/Iinvoice.dto";
import { BuyersDetailsRequiredValidator } from "../validator/buyerDetails.required.validator";
import { IsMatchingTotalIncludingTax } from "../validator/totalAmount.validator";
import { IsConsolidatedBuyersNameValid } from "../validator/buyerName.consolidated.validator";
import { IsConsolidatedBuyersSstRegistrationValid } from "../validator/buyerSstRegistration.validator";
import { DuplicationValidation } from "../validator/duplication.validator";
import { IsBuyerRegNoValid } from "../validator/buyerRegistrationNo.validator";
import { NumberMaxLength } from "../validator/numberMaxLengthValidator";
import { IsConsolidatedBuyersContactNumberValid } from "../validator/buyerContactNumberInConsolidation.validator";
import { IsConsolidatedEInvoiceDateValid, IsConsolidatedEInvoiceTimeValid } from "../validator/eInvoiceDate.consolidated.validator";
import { IsConsolidatedBuyersTinValid } from "../validator/buyerTinInConsolidation.validator";
import { IsSupplierMsicCodeRequired } from "../validator/supplier.msic.required.validator";
import { IsSupplierBusinessActivityRequired } from "../validator/supplier.bussinessActivity.required.validator";
import { IsBuyerCountryForSelfInvoiceValid } from "../validator/selfInvoice.buyerCountry.validator";
import { ShippingDto } from "./shipping.dto";
import { IsPostCodeRequired } from "../validator/shipping/postCode.required.validator";
import InvoiceEntity from "../entities/invoice.entity";
import { IsTotalNetAmountValid } from "../validator/totalNetAmount.validator";
import { IsTotalExcludingTaxInvoiceLevel } from "../validator/totalExcludingTaxInvoiceLevel.validator";
import { ChargeValidator } from "../validator/charge.validator";
import { IsCompanyValid } from "../validator/company.validator";
import { IsTotalPayableAmountValid } from "../validator/totalPayableAmount.validator";
import { IsTotalAdditionalDiscountValid } from "../validator/total-additional-discount.validator";
import { IsPrepaymentValid } from "../validator/prepayment.validator";
import { DTORegExp } from "src/common/validators/dtoValidator";
import { TransformValidNumStringToDecimal } from "src/common/decorators/transforms.decorator";
import { allIncoterms, Incoterms } from "../entities/enum/incoterms.enum";
import { IsUnique } from "../validator/is-unique.validator";
import { InvoiceType } from "../constants/invoice-type";
import { FreeTradeAgreementDto, RefNoOfCustomForm1To9Dto, RefNoOfCustomForm2Dto } from "./invoice-additional.dto";
import { IsEndDateAfterStartDateConstraint } from "../validator/endDateAfterStartDate.validator";
import { IsEInvoiceDateCurrentDate } from "../validator/e-invoice-date.current-date.validator";
import { IsIncotermValid } from "../validator/incoterms.validator";
import { IsConsolidatedBuyersPostCodeValid } from "../validator/buyerPostCodeInConsolidation.validator";
import { IsConsolidatedBuyersStateValid } from "../validator/buyerSateInConsolidation.validator";
import { IsConsolidatedBuyersCityValid } from "../validator/buyerCityInConsolidation.validator";
import { IsConsolidatedBuyersCountryValid } from "../validator/buyerCountryInConsolidation.validator";
import { IsConsolidatedClassificationsValid } from "../validator/consolidation.validator";
import { IsNotEmptyOrArrayWithStrings } from "../validator/isEmptyStringOrArray.validator";
import { InvoiceExtraFieldsDto } from "./invoice-extra-fields.dto";
import { DuplicationOfPrepaymentReferenceNumber } from "../validator/prepayment-reference-number.duplicate";


export class DocumentDto {
  @ApiProperty()
  @IsOptional({ message: "Please enter a id" })
  @IsString()
  id: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a document type" })
  @IsString()
  documentType: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a document description" })
  @IsString()
  documentDescription: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a mapped field name" })
  @IsString()
  mappedFieldName: string;
}

export class ChargeDto {
  @ApiProperty({ example: 0 })
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: "The charge/fee amount should be a number." },
  )
  @Min(0, { message: "The charge/fee amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The charge/fee amount is not in standard format. length is over 31",
  })
  amount: number;

  @ApiProperty({ example: "reasone" })
  @IsOptional({ message: "Please enter a reason of charge" })
  @IsString()
  @Matches(DTORegExp.ONLY_HYPHEN.regex, {
    message: DTORegExp.ONLY_HYPHEN.message("Reason of charge"),
  })
  reason: string;
}

export class TotalAdditionalDiscountDto {
  @ApiProperty({ example: 0 })
  @IsOptional()
  @IsNumber(
    { maxDecimalPlaces: 4 },
    { message: "The additional discount amount should be a number." },
  )
  @Min(0, { message: "The additional discount amount is not in standard format. min 0" })
  @Validate(NumberMaxLength, [18], {
    message: "The additional discount amount is not in standard format. length is over 31",
  })
  additionalDiscountAmount: number;

  @ApiProperty({ example: "reasone"})
  @IsOptional({ message: "Please enter a reason of additional discount" })
  @IsString()
  @Matches(DTORegExp.ONLY_HYPHEN.regex, {
    message: DTORegExp.ONLY_HYPHEN.message("Reason of additional discount"),
  })
  additionalDiscountReason: string;
}

// create invoice dto
export class CreateInvoiceDto implements IinvoiceDto {
  @ApiProperty({ example: true })
  @IsBoolean()
  @IsOptional()
  isSaved: boolean;

  @ApiProperty({ example: "IN2024-07-03-06626" })
  @IsNotEmpty({
    message: "Please enter a party request invoice id / serial no.",
  })
  @Matches(DTORegExp.ONLY_HYPHEN_UNDERSCORE_DOT_AND_SLASH.regex, {
    message: DTORegExp.ONLY_HYPHEN_UNDERSCORE_DOT_AND_SLASH.message("eInvoiceNo"),
  }) 
  @MaxLength(50)
  @IsString()
  @Validate(DuplicationValidation)
  eInvoiceNo: string;

  @ApiProperty()
  @ValidateIf((o) => ['02', '03', '04', '12', '13', '14'].includes(o.invoiceType))
  @IsString({ each: true })
  @Validate(IsNotEmptyOrArrayWithStrings)
  originalInvRefNo: string[] | string;

  @ApiProperty()
  @Transform(({ value }) => (value === '' ? undefined : value))
  @IsOptional()
  @IsString()
  freqOfBill: string;

  @ApiProperty({example: "A1234567778" })
  @IsOptional()
  @MaxLength(150)
  // @Matches(DTORegExp.ONLY_HYPHEN.regex, {
  //   message: "Bill Reference Number is not in standard format",
  // })
  billRefNumber?: string;

  @ApiProperty({ example: "MYS" })
  @IsOptional({ message: "Please enter a country code" })
  @IsString()
  @Length(3, 6, {
    message:
      "The Country of Origin is not in standard format, length must be 3 characters long",
  })
  @Matches(DTORegExp.ONLY_LETTERS.regex, {
    message: DTORegExp.ONLY_LETTERS.message("Country Code"),
  })
  countryCode: string;

  @ApiProperty({ example: "2024-07-29" })
  @IsNotEmpty({ message: "The e-invoice Date/e-Invoice Time is not in the standard format." })
  @MaxLength(10, { message: "The e-invoice Date/e-Invoice Time is not in the standard format." })
  @Matches(DTORegExp.ONLY_DATE_WITH_HYPHENE.regex, { message: "The e-invoice Date/e-Invoice Time is not in the standard format." })
  // @IsConsolidatedEInvoiceDateValid()
  @IsEInvoiceDateCurrentDate()
  eInvoiceDate: string;

  @ApiProperty({ example: "02:30:00Z" })
  @IsConsolidatedEInvoiceTimeValid()
  eInvoiceTime: string;


  @ApiProperty({ example: 51554.97 })
  // @IsPositive({
  //   message:
  //     "The Total Excluding tax amount is not standard: should be positive",
  // })
  // @Min(0,{message: "The Total Excluding tax amount can be equal or more than 0"})
  // @IsNumber(
  //   { maxDecimalPlaces: 4 },
  //   {
  //     message:
  //       "The Total Excluding tax amount is not standard: should be a number with max 4 decimal place",
  //   },
  // )
  @IsNotEmpty({ message: "Please enter a total excluding tax" })
  @Validate(NumberMaxLength, [18], {
    message: "The Total Excluding tax amount is not standard: max length 18",
  })
  // @IsMatchingTotalExcludingTax()
  // @IsTotalExcludingTaxInvoiceLevel()
  totalExcludingTax: number;

  @ApiProperty({ example: 54648.27 })
  @IsNotEmpty({ message: "Please enter a total including tax" })
  // @IsNumber(
  //   { maxDecimalPlaces: 4 },
  //   {
  //     message:
  //       "The Total Including tax amount is not standard: should be a number with max 4 decimal place",
  //   },
  // )
  // @Min(0,{message: "The Total including tax (SST) value is not standard."})
  // @IsPositive({
  //   message: "The Total including tax (SST) value is not standard.",
  // })
  // @IsMatchingTotalIncludingTax()
  totalIncludingTax: number;

  @ApiProperty({
    title: "Total Additional Discount Amount",
    example: 0
  })
  @TransformValidNumStringToDecimal()
  @IsOptional()
  // @IsNumber(
  //   { maxDecimalPlaces: 2 },
  //   { message: "The Total Additional Discount Amount should be a number." },
  // )
  // @Min(0, { message: "The Total Additional Discount Amount is not in standard format. min 0" })
  // @Validate(NumberMaxLength, [18], {
  //   message: "The Total Additional Discount Amount is not in standard format. length is over 31",
  // })
  @IsTotalAdditionalDiscountValid({
    message: "Total Additional Discount amount and Total Additional Discount Details does not match!",
  })
  totalAdditionalDiscountAmount: number;

  @ApiProperty({ isArray: true, type: TotalAdditionalDiscountDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => TotalAdditionalDiscountDto)
  totalAdditionalDiscountDetails: TotalAdditionalDiscountDto[];

  @ApiProperty({
    title: "Total rounding amount",
    example: 0
  })
  @IsOptional()
  // @IsNotEmpty({
  //   message: "The rounding Amount is not in the standard format.",
  // })
  // @IsNumber(
  //   { maxDecimalPlaces: 2 },
  //   { message: "The rounding amount should be a number." },
  // )
  // @Min(0, { message: "The rounding amount is not in standard format. min 0" })
  // @Validate(NumberMaxLength, [18], {
  //   message: "The rounding amount is not in standard format. length is over 18",
  // })
  roundingAmount: number;

  @ApiProperty({ example: "1"})
  @IsNotEmpty({ message: "Please enter a invoice version" })
  @IsString()
  @Matches(DTORegExp.ONLY_NUMBER_AND_DOT.regex, {
    message: "The Invoice version is not in standard format",
  })
  @MaxLength(5, {message: "The invoice version should be maximum 5 characters long"})
  invoiceVersion: string;

  @ApiProperty()
 // @IsNotEmpty({ message: "Please enter a invoice purpose" })
  @IsString()
  @IsOptional()
  invoicePurpose: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  @MaxLength(150)
  bankAccountNumber: string;

  @ApiProperty({ example: "MYR" })
  @IsNotEmpty({ message: "Please enter a invoice currency code" })
  @IsString()
  @Length(3, 3, {
    message:
      "The Currency Code does not follow the standard code:  should be 3 characters long",
  })
  @Matches(DTORegExp.ONLY_LETTERS.regex, {
    message: "The Currency Code does not follow the standard code",
  })
  invoiceCurrencyCode: string;

  @ApiProperty({ example: "HR" })
  @IsCompanyValid()
  // @IsString({ message: "The eInvoce company code must be string" })
  // @IsNotEmpty({ message: "Please enter your company code" })
  companyCode: string;

  @ApiProperty({ example: "01" })
  @IsNotEmpty({ message: "Please enter a invoice type" })
  @IsString()
  @Length(2, 2, {
    message:
      "The e-Invoice type does not follow the standard code, length must be 2 characters long",
  })
  @Matches(DTORegExp.ONLY_NUMBER.regex, {
    message: "The e-Invoice type is not in standard format",
  })
  @IsEnum(InvoiceType, { message: "The e-Invoice type must be a valid enum value" })
  invoiceType: string;

  @ApiProperty({ example: "2024-06-01" })
  @Transform(({ value }) => (value == '' ? null: value))
  @IsOptional({ message: "Please enter a invoice billing start date" })
  @IsString()
  billingStartDate: string;

  @ApiProperty({ example: "2024-06-29" })
  @Transform(({ value }) => (value == '' ? null: value))
  @IsOptional({ message: "Please enter a invoice billing start date" })
  @IsString()
  @Validate(IsEndDateAfterStartDateConstraint)
  billingEndDate: string;

  @ApiProperty({ example: "1.0" })
  @Transform(({ value }) => (value == '' ? 1.0000 : value))
  @ValidateIf(
    (o, value) =>
      o.buyerDetails?.country !== "MALAYSIA" &&
      o.buyerDetails?.country !== "MYS",
  )
  @IsNotEmpty({ message: "The Currency exchange rate is missed." })
  // @IsDecimal(
  //   { force_decimal: true, decimal_digits: "1,4" },
  //   { message: "The Currency exchange rate is not standard." },
  // )
  // @Matches(DTORegExp.ONLY_NUMBER_AND_DOT.regex, {
  //   message: DTORegExp.ONLY_NUMBER_AND_DOT.message(
  //     "The Currency exchange rate",
  //   ),
  // })
 // @MaxLength(15, { message: "The Currency exchange rate is not standard." })
  exchangeRate: string;

  @ApiProperty({ example: 0 })
  @IsOptional()
 // @IsNumber({ maxDecimalPlaces: 2 })
  amountExemptedTax: number;

  @ApiProperty({ example: 0 })
  @IsOptional({ message: "Please enter a product details of tax exemtion" })
  @IsString()
  @Matches(DTORegExp.ALLOWED_HY_DOT_SPACE.regex, {
    message: DTORegExp.ALLOWED_HY_DOT_SPACE.message("Details of Tax Exemption"),
  })
  detailsOfTaxExemtion: string;

  @ApiProperty({ example: "05"})
  @IsOptional({ message: "Please enter a invoice payment mode" })
  @IsString()
  paymentMode: string;

  // @ApiProperty()
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 4 }, { message: "Prepayment Amount is not in standard format." })
  // @IsPrepaymentValid()
  prepaymentAmount?: number | null;

  // @ApiProperty({ example: "2024-07-29" })
  @IsOptional()
  // @IsString({ message: "Prepayment Date is not in standard format." })
  // @MaxLength(12, { message: "Prepayment Date is not in standard format." })
  // @Matches(DTORegExp.ONLY_DATE_WITH_HYPHENE.regex, {
  //   message: "Prepayment Date is not in standard format.",
  // })
  // @IsPrepaymentValid()
  @Transform(({ value }) => (value == '' ? null : value))
  prepaymentDate?: string | null;

  // @ApiProperty({ example: "08:30:00Z" })
  @IsOptional()
  @IsString({ message: "Prepayment Time is not in standard format." })
  @MaxLength(12, { message: "Prepayment Time is not in standard format." })
  // @Matches(DTORegExp.ONLY_TIME_WITH_Z.regex, {
  //   message: "Prepayment Time is not in standard format.",
  // })
  // @IsPrepaymentValid()
  prepaymentTime?: string | null;

  @IsOptional()
  // @IsPrepaymentValid()
  @Validate(DuplicationOfPrepaymentReferenceNumber)
  prepaymentReferenceNumber?: string | null;

  @ApiProperty({ example: "Payment method is Debit" })
  @IsOptional()
  @MaxLength(300)
  @IsString({ message: "Payment terms must be of type string" })
  paymentTerms: string;

  @ApiProperty({ type: RefNoOfCustomForm1To9Dto })
  @IsOptional()
  @Type(() => RefNoOfCustomForm1To9Dto)
  refNoOfCustomForm_1_9_etc: RefNoOfCustomForm1To9Dto;

  @ApiProperty({ type: FreeTradeAgreementDto })
  @IsOptional()
  @Type(() => FreeTradeAgreementDto)
  freeTradeAgreement: FreeTradeAgreementDto;

  @ApiProperty({ type: RefNoOfCustomForm2Dto })
  @IsOptional()
  @Type(() => RefNoOfCustomForm2Dto)
  refNoOfCustomForm_2: RefNoOfCustomForm2Dto;

  @ApiProperty({ type: "enum", enum: Incoterms, required: false })
  @Transform(({ value }) => (value === '' ? null : value))
  @IsOptional()
  // @Matches(DTORegExp.ONLY_LETTERS.regex, {
  //   message: DTORegExp.ONLY_LETTERS.message("Incoterms"),
  // })
  @IsEnum(Incoterms, {
    message:
      "Incoterm must be one of " +
      allIncoterms()
        .map((key) => Incoterms[key])
        .join(", "),
  })
  // @IsIncotermValid()
  incoterms: Incoterms;

  @ApiProperty()
 // @IsNotEmpty({ message: "The Issuer's Digital Signature is missed." })
 @IsOptional()
  @MaxLength(300, {
    message: "The Issuer's Digital Signature is not in standard format.",
  })
  issuerDigitalSignature: string;


  @ApiProperty({ type: SupplierDto })
  // @IsSupplierCountryForSelfInvoiceValid()
  @IsSupplierMsicCodeRequired()
  @IsSupplierBusinessActivityRequired()
  @IsObject({ message: "Please input supplier details" })
  @ValidateNested({ each: true })
  @Type(() => SupplierDto)
  supplierDetails: SupplierDto;

  @ApiProperty({ type: BuyerDto })
  @IsObject({ message: "Please input buyer details" })
  @IsBuyerCountryForSelfInvoiceValid()
  @IsBuyerRegNoValid()
  // @IsConsolidatedBuyersNameValid()
  // @IsConsolidatedBuyersContactNumberValid()
  // @IsConsolidatedBuyersTinValid()
  // @IsConsolidatedBuyersSstRegistrationValid()
  // @IsConsolidatedBuyersPostCodeValid()
  // @IsConsolidatedBuyersStateValid()
  // @IsConsolidatedBuyersCityValid()
  // @IsConsolidatedBuyersCountryValid()
  @Validate(BuyersDetailsRequiredValidator)
  @ValidateNested({ each: true })
  @Type(() => BuyerDto)
  buyerDetails: BuyerDto;

  @ApiProperty({ type: ShippingDto })
  @IsOptional()
  @IsObject({ message: "Please input shipping details" })
  @IsPostCodeRequired()
  @ValidateNested({ each: true })
  @Type(() => ShippingDto)
  shippingDetails: ShippingDto;

  @ApiProperty({ isArray: true, type: InvoiceDetailsDto })
  @ArrayNotEmpty({ message: "Please input invoice details" })
  @IsConsolidatedClassificationsValid()
  @ValidateNested({ each: true })
  @Type(() => InvoiceDetailsDto)
  invoiceDetails: InvoiceDetailsDto[];

  @ApiProperty({type: InvoiceExtraFieldsDto})
  @IsOptional()
  @Type(() => InvoiceExtraFieldsDto)
  extraFields: InvoiceExtraFieldsDto

  @ApiProperty()
  @IsOptional({ message: "The Total Fee Charge Amount is missed" })
  // @IsNumber(
  //   // { maxDecimalPlaces: 2 },
  //   {},
  //   { message: "The Total Fee Charge is not in standard format" },
  // )
  // @Validate(NumberMaxLength, [18], {
  //   message:
  //     "The maximum data length of The Total Fee Charge should be 31 characters",
  // })
  // @Validate(ChargeValidator, {
  //   each: true,
  //   message: "The Total Fee Charge is not in standard format",
  // })
  totalFeeChargeAmount: number;

  @ApiProperty({ isArray: true, type: ChargeDto })
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => ChargeDto)
  feeChargeDetails: ChargeDto[];

  @ApiProperty({ example: 54648.27 })
  @IsNotEmpty({
    message: "Total Payable Amount is not in the standard format.",
  })
  // @IsNumber({ maxDecimalPlaces: 4 })
  // @IsTotalPayableAmountValid()
  totalPayableAmount: number;

  // @ApiProperty()
  @IsOptional()
 // @IsNumber({ maxDecimalPlaces: 2 }, { message: "Total Net Amount is not in standard format." })
  // @Validate(NumberMaxLength, [18], {
  //   message: "The Total Net amount is not standard: max length 18",
  // })
  // @IsTotalNetAmountValid()
  totalNetAmount: number;

  @IsOptional()
  Company: any;
  source: string;
  sftpData: string;
  originalInvoiceId: number;

  @ApiProperty()
  @IsOptional()
  @IsString({ message: "Refund Note Reason is not in the standard format."})
  refundNoteReason?: string;



}
