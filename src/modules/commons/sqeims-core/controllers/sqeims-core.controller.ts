import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { SqeimsCoreService } from "../services/sqeims-core.service";
import { ApiBody, ApiConsumes, ApiOperation } from "@nestjs/swagger";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiTags } from "../../../../common/constants/api-tags";
import { UseRoles } from "nest-access-control";
import { PermissionAction, PermissionPossession, PermissionResource } from "src/modules/role/entities/permission.entity";

@Controller("sqeims-core")
export class SqeimsCoreController {
  constructor(private readonly coreService: SqeimsCoreService) {}

  @Post("seed")
  @ApiOperation({
    tags: [ApiTags.CORE],
    summary:
      "generate new invoices for particular month based on an excel file",
  })
  @UseInterceptors(FileInterceptor("spreadsheet"))
  @ApiConsumes("multipart/form-data")
  @ApiBody({
    schema: {
      type: "object",
      properties: {
        spreadsheet: {
          type: "string",
          format: "binary",
          description:
            "A spreadsheet containing the invoices for the said month-year",
        },
      },
    },
  })
  @UseRoles({
    resource: PermissionResource.CORE,
    action: PermissionAction.CREATE,
    possession: PermissionPossession.ANY,
})
  async seed(@UploadedFile() spreadsheet: Express.Multer.File) {
    return await this.coreService.seedCore(spreadsheet);
  }
}
