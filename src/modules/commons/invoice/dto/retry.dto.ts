import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, IsString } from "class-validator";

export class RetryDto {
    @ApiProperty()
    @IsNotEmpty({
      message: "Please enter a party request invoice id / serial no.",
    })
    @IsString()
    eInvoiceNo: string
}
export class SftpResponseFileDto {
    @ApiProperty()
    @IsNotEmpty({
        message: "Please enter a SFTP fileName",
    })
    @IsString()
    fileName: string
}
