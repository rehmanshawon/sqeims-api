import { ApiProperty } from "@nestjs/swagger";
import {
  IsOptional,
  IsString,
} from "class-validator";

export class RefNoOfCustomForm1To9Dto{
  @ApiProperty()
  @IsOptional({ message: "Please enter a id" })
  @IsString()
  id: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a document type" })
  @IsString()
  documentType: string;
}

export class RefNoOfCustomForm2Dto{
  @ApiProperty()
  @IsOptional({ message: "Please enter a id" })
  @IsString()
  id: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a document type" })
  @IsString()
  documentType: string;
}

export class FreeTradeAgreementDto{
  @ApiProperty()
  @IsOptional({ message: "Please enter a id" })
  @IsString()
  id: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a document type" })
  @IsString()
  documentType: string;

  @ApiProperty()
  @IsOptional({ message: "Please enter a document type" })
  @IsString()
  documentDescription: string;
}