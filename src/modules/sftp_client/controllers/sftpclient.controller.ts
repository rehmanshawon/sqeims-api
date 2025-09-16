import { Controller, Optional, Param, Post } from "@nestjs/common";
import { ApiOperation } from "@nestjs/swagger";
import { ApiTags } from "src/common/constants/api-tags";
import { SFTPClientService } from "../services/sftpclient.service";

@Controller("sftpclient")
export class SftpClientController {
    constructor(
        @Optional() private readonly sftpClientService: SFTPClientService,
    ) { }

    // @Post("archive/:companyCode/:fileName")
    // @ApiOperation({
    //     tags: [ApiTags.SFTP_CLIENT],
    //     summary: "Save file in sftp client",
    // })
    // async saveToSFTPClient(
    //     @Param("fileName") fileName: string,
    //     @Param("companyCode") companyCode: string,
    // ): Promise<any> {
    //     return this.sftpClientService.archive(fileName, companyCode)
    // }


    @Post("response/:fileName")
    @ApiOperation({
        tags: [ApiTags.SFTP_CLIENT],
        summary: "Archive file in sftp",
    })
    async findResponseFileByFileName(
        @Param("fileName") fileName: string,
    ) {
        try {
            if (this.sftpClientService) return await this.sftpClientService.moveSftpResponseFile(fileName);
        } catch (error) {
            return ({ message: 'Error processing file', error: error.message || error, });
        }
    }
}
