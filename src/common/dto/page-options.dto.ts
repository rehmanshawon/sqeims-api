import { ApiPropertyOptional } from "@nestjs/swagger";
import { Type } from "class-transformer";
import { IsOptional, IsInt, Min, Max } from "class-validator";
import { ToInt } from "../decorators/transforms.decorator";

export class PageOptionsDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  @ToInt()
  page?: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 1000, default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(1000)
  @IsOptional()
  @ToInt()
  limit?: number = 20;
}
