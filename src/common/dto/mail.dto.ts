import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import {
  IsOptional,
  IsString,
  IsEmail,
  IsArray,
  ValidateNested,
} from "class-validator";

export class AttachmentDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  filename: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => String || Buffer || File)
  path: string | Buffer | File;
}

export class MailDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  subject: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  body: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: any[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsEmail()
  to: string;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  bcc: string[];
}
