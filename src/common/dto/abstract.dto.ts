import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";

export class AbstractDto {
  @ApiProperty()
  id?: number;

  @ApiProperty()
  createdAt?: Date;

  @ApiProperty()
  updatedAt?: Date;

  @ApiProperty()
  createdBy?: number;

  @ApiProperty()
  updatedBy?: number;

  @ApiPropertyOptional()
  status?: boolean;

  @ApiProperty()
  deletedAt: Date;

  @ApiProperty()
  deletedBy: number;

  @ApiPropertyOptional()
  isDeleted?: boolean;
}
