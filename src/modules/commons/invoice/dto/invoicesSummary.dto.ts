import { ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString } from "class-validator";
import { PageOptionsDto } from "src/common/dto/page-options.dto";

export class InvoicesSummaryDTO extends PageOptionsDto {
  // invoice Id uuid,
  @ApiPropertyOptional({ type: Date })
  @IsString()
  @IsOptional()
  uuid?: string;
  // date,
  @ApiPropertyOptional({ type: Date })
  @IsString()
  @IsOptional()
  date?: Date;
  // supplier,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  supplier?: string;
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  action?: string;

  // // Party id,
  // @ApiPropertyOptional({ type: String })
  // @IsString()
  // @IsOptional()
  // partyId?: string;
  // // Party name,
  // @ApiPropertyOptional({ type: String })
  // @IsString()
  // @IsOptional()
  // partyName?: string;
  // Invoice No : receive from supplier,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  InvoiceNo?: string;
  // UUId : (IRBUUID) Receive from irb if (validate true),
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  irbmUuid?: string;
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  invoiceType?: string;
  // Error code : Receive from irb if (validate false)',
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  errorCode?: string;
  // sales tax category : receive from supplier ,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  salesTaxCategory?: string;
  // Total Exclusicve tax,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  totalExclusiveTax?: string;
  // tax: ,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  salesTax?: string;
  // Total Inclusicve tax,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  totalInclusiveTax?: string;
  // status,
  @ApiPropertyOptional({ type: String })
  @IsString()
  @IsOptional()
  status?: string;
}
