import { ApiProperty } from "@nestjs/swagger";
import { IsNotEmpty } from "class-validator";

export class InAppNotificationDto {
    @ApiProperty()
    @IsNotEmpty({ message: "Please enter notification message title" })
    title: string;

    @ApiProperty()
    @IsNotEmpty({ message: "Please enter notification message description" })
    description: string;
}

export class InAppNotificationEvent {
    userId: string
}