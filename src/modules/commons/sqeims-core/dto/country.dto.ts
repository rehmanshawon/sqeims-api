import { IsNotEmpty, IsOptional, IsString, Length, Matches } from "class-validator";

export class CountryDto {
    readonly id: number;

    @IsString()
    @IsNotEmpty()
    readonly name: string;

    @IsString()
    @IsOptional()
    readonly isoCode: string;

    @IsString()
    @IsNotEmpty()
    @Length(3, 3, { message: 'Currency Code should be 3 characters long.' })
    @Matches(/^[A-Z]+$/, {
        message: 'Currency Code should only contain Capital letters.',
    })
    readonly code: string;
    constructor(name: string, code: string, id: number, isoCode:string) {
        this.name = name;
        this.code = code;
        this.id = id;
        this.isoCode = isoCode;
    }
}
