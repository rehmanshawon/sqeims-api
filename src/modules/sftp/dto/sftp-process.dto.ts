import { IsBoolean, IsInt, IsOptional, IsString, IsArray, IsDate, Length, IsObject } from 'class-validator';

export class CreateSftpProcessDto {
    @IsString()
    @Length(1, 500)
    name: string;

    @IsString()
    @Length(1, 500)
    systemName: string;

    @IsString()
    processingPath: string;

    @IsString()
    outboundPath: string;

    @IsString()
    clientOutboundPath: string;

    @IsInt()
    @IsOptional()
    numberOfInvoice?: number;

    @IsBoolean()
    @IsOptional()
    movedToOutbound?: boolean;

    @IsDate()
    @IsOptional()
    nextHitTime?: Date;

    @IsInt()
    @IsOptional()
    hitCount?: number;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    invoiceNumbers?: string[];
    
    @IsOptional()
    @IsObject()
    originalPayloadMapper?: Record<string, any>;
}

export class UpdateSftpProcessDto {
    @IsString()
    @IsOptional()
    @Length(1, 500)
    name?: string;

    @IsString()
    @IsOptional()
    @Length(1, 500)
    systemName?: string;

    @IsString()
    @IsOptional()
    processingPath?: string;

    @IsString()
    @IsOptional()
    outboundPath?: string;

    @IsInt()
    @IsOptional()
    numberOfInvoice?: number;

    @IsBoolean()
    @IsOptional()
    movedToOutbound?: boolean;

    @IsDate()
    @IsOptional()
    nextHitTime?: Date;

    @IsInt()
    @IsOptional()
    hitCount?: number;

    @IsArray()
    @IsString({ each: true })
    @IsOptional()
    invoiceNumbers?: string[];

    @IsOptional()
    @IsObject()
    originalPayloadMapper?: Record<string, any>;
}
