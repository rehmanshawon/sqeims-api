import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IsOptional, IsString, IsNotEmpty, IsEnum } from "class-validator";
import { Trim } from "../../../common/decorators/transforms.decorator";
import { ResourceStatus } from "../entities/resource.entity";

export class ResourceCreateDto {
  @ApiProperty()
  @IsNotEmpty({ message: "Please enter resource name" })
  @Trim()
  @IsString()
  resourceName: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter resource path" })
  @Trim()
  @IsString()
  resourcePath: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter resource mime type" })
  @Trim()
  @IsString()
  resourceMimeType: string;

  @ApiProperty()
  @IsNotEmpty({ message: "Please enter resource category" })
  @Trim()
  @IsString()
  resourceCategory: string;

  @ApiPropertyOptional({ type: "enum", enum: ResourceStatus })
  @IsOptional({ message: "Please enter resource status" })
  @IsEnum(ResourceStatus, {
    message: "resource status must be one of active or inactive",
  })
  resourceStatus: ResourceStatus;
}

export class ResourceUpdateDto extends ResourceCreateDto {
  @ApiProperty()
  @IsNotEmpty()
  id?: number;
}
