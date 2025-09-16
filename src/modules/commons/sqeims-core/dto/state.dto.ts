import { IsNotEmpty, IsOptional, IsString, Length, Matches } from "class-validator";

export class StateDto {
    readonly id: number;

    @IsString()
    @IsNotEmpty()
    readonly name: string;

    @IsString()
    @IsOptional()
    readonly countryCode: string;

    @IsString()
    @IsNotEmpty()
    @Length(3, 3, { message: 'Currency Code should be 3 characters long.' })
    @Matches(/^[A-Z]+$/, {
        message: 'Currency Code should only contain Capital letters.',
    })
    readonly stateCode: string;
    constructor(id: any, name: string, code: string, countryCode: string,) {
        this.id = id;
        this.name = name;
        this.stateCode = code;
        this.countryCode = countryCode;
    }
}
