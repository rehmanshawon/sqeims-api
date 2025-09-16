import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
// import { SftpProcess } from "src/modules/sftp/entities/sftp-process.entity";
import { SftpProcessService } from "src/modules/sftp/services/sftp-process.service";
import { InvoiceParser } from "src/modules/invoice/services/invoice-parser.service";
import { QUEUE_MOVE_TO_OUTBOUND } from "../constants/scheduler.constants";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";

@Processor(QUEUE_MOVE_TO_OUTBOUND)
export class MoveToOutboundProcessor {
    constructor(
        private readonly sftpProcessService: SftpProcessService,
        // private readonly sftpClient: SftpClientService,
        private readonly invoiceParser: InvoiceParser,
        // @InjectRepository(SftpProcess)
        // private readonly sftpProcess: Repository<SftpProcess>,
    ) { }

    @Process()
    async handleMoveToOutbound(job: Job<any>): Promise<void> {

        if (!job?.data) {
            console.log("[${LOCK_RESOURCE.MOVETOOUTBOUND}] Skipping job due to missing data.");
            return;
        }

        try {
            // Fetch SFTP process data
            const data = await this.sftpProcessService.findOne(job?.data?.id);
            if (!data) {
                console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] No SFTP process found for ID: ${job?.data?.id}`);
                return;
            }

            // Construct the processing path
            const processingPath = `${data?.processingPath}/${data?.systemName}`;

            // Check if the path exists
            // const existingFile = await this.sftpClient.exists(processingPath);

            // if (existingFile) {

                await this.invoiceParser.processedFileMoveToOutbound(
                    data?.id,
                    data?.name,
                    data?.systemName,
                    data?.processingPath,
                    data?.outboundPath,
                    data?.clientOutboundPath,
                    data?.invoiceNumbers,
                    data?.originalPayloadMapper,
                );

                console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] Files moved to outbound for: ${data?.name}`);
            // } else {
            //     data.movedToOutbound = true;
            //     await this.sftpProcessService.update( data.id, data );
            //     console.log(`[${LOCK_RESOURCE.MOVETOOUTBOUND}] Path does not exist: ${processingPath}. Skipping file move.`);
            // }
        } catch (error) {
            console.error("[${LOCK_RESOURCE.MOVETOOUTBOUND}] Error in handleMoveToOutbound:", error.message);
        }

    }
}
