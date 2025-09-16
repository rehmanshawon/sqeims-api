import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, MaxLength, IsString } from "class-validator";

export class DataMappingTypeDto {
    @ApiProperty()
    @IsNotEmpty({ message: "Please enter a Table Name" })
    @MaxLength(50, {
        message:
            "The Table Name is not aligned with the standard format. Length must be at most 50.",
    })
    @IsString({
        message:
            "The Table Name is not aligned with the standard format. The field must be string.",
    })
    tableName: string;


    @ApiProperty()
    @IsNotEmpty({ message: "Please enter a field to map" })
    @MaxLength(50, {
        message:
            "The field to map is not aligned with the standard format. Length must be at most 50.",
    })
    @IsString({
        message:
            "The field to map is not aligned with the standard format. The field must be string.",
    })
    fieldToMap: string;
}