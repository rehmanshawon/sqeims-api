import { Controller, Param, Post, Res } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "src/common/constants/api-tags";
import { SftpService } from "../services/sftp.service";
import { UtilsService } from "../../../shared/services/utils.service";
import { InvoiceIO } from "src/modules/invoice/services/invoice-io.service";

@Controller("sftp")
export class SftpController {
  constructor(
    private readonly sftpService: SftpService,
    private readonly utilsService: UtilsService,
    private readonly invoiceIO: InvoiceIO,
  ) { }

  @Post("archive/:companyCode/:fileName")
  @ApiOperation({
    tags: [ApiTags.SFTP],
    summary: "Archive file in sftp",
  })
  async archive(
    @Param("fileName") fileName: string,
    @Param("companyCode") companyCode: string,
  ): Promise<any> {
    return this.invoiceIO.archive(fileName, companyCode)
  }
}
