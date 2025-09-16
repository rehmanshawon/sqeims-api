import { IsNumber, IsString, IsDate, IsOptional } from 'class-validator';

export class CreateUserAuthTokenDto {
    @IsNumber()
    @IsOptional()
    userId: number;

    @IsString()
    token: string;

    @IsDate()
    expiryDate: Date;

    @IsString() // Ensure the uuid is a string
    @IsOptional() // Mark as optional since it will be generated programmatically
    uuid?: string;
}