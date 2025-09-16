import { ApiProperty } from "@nestjs/swagger";
import { IsString,IsNotEmpty } from "class-validator";

export class CreateBusinessAppDto {
    @ApiProperty({example: "Danonne"})
    @IsString({ message: 'App name should be string' })
    @IsNotEmpty({ message: 'App name should not be empty' })
    appName: string;
}
