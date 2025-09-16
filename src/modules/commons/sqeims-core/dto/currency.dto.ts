import CurrencyEntity from "../entities/currency.entity";
import {IsNotEmpty, IsString, Length, Matches} from "class-validator";

export class CurrencyDto {
    readonly id: number;

    @IsString()
    @IsNotEmpty()
    readonly name: string;

    @IsString()
    @IsNotEmpty()
    @Length(3, 3, { message: 'Currency Code should be 3 characters long.' })
    @Matches(/^[A-Z]+$/, {
        message: 'Currency Code should only contain Capital letters.',
    })
    readonly code: string;
    constructor(name: string, code: string) {
        this.name = name;
        this.code = code;
    }
}
