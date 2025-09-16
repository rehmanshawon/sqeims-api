import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty, MaxLength, IsString, IsOptional } from "class-validator";

export class IdDto {
    @ApiProperty({
        description: 'Id Of Data Mapping Type',
    })
    id: number;
}

export class DepartmentIdDto {
    @ApiProperty({
        description: 'Id Of Department',
    })
    id: number;
}

export class DataMappingDto {
    @ApiProperty()
    @IsNotEmpty({ message: "Please enter a Client Code" })
    @MaxLength(50, {
        message:
            "The Client Code is not aligned with the standard format. Length must be at most 50.",
    })
    @IsString({
        message:
            "The Client Code is not aligned with the standard format. The field must be string.",
    })
    clientCode: string;


    @ApiProperty()
    @IsNotEmpty({ message: "Please enter a Client Code" })
    @MaxLength(50, {
        message:
            "The Client Code is not aligned with the standard format. Length must be at most 50.",
    })
    @IsString({
        message:
            "The Client Code is not aligned with the standard format. The field must be string.",
    })
    irbmCode: string;

    @ApiProperty({
        description: 'Data Mapping Type',
    })
    @IsOptional()
    dataMappingType?: IdDto;

    @ApiProperty({
        description: 'Department',
    })
    @IsOptional()
    department?: DepartmentIdDto;
}

