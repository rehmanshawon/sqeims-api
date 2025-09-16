import { IsNotEmpty, IsString, Length, Matches } from "class-validator";

export class CityDto {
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
    readonly cityCode: string;
    constructor(id: any, name: string, code: string) {
        this.name = name;
        this.id = id;
        this.cityCode = code;
    }
}
