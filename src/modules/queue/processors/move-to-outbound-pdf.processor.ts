import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_MOVE_TO_OUTBOUND_PDF } from "../constants/scheduler.constants";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { InvoiceIO } from "src/modules/invoice/services/invoice-io.service";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";

@Processor(QUEUE_MOVE_TO_OUTBOUND_PDF)
export class MoveToOutboundPDFProcessor {
    constructor(
        private readonly invoiceIO: InvoiceIO,
        private readonly invoiceService: InvoiceService,
    ) { }

    @Process()
    async handleMoveToOutboundPDF(job: Job<any>): Promise<void> {

        if (!job?.data) {
            console.log(`[${LOCK_RESOURCE.PDF}] Skipping job due to missing data.`);
            return;
        }

        try {
            const invoice = job.data.invoice;
            
            console.log(`[${LOCK_RESOURCE.PDF}] PDF Response Call for ` + invoice.eInvoiceNo);
            
            if(await this.invoiceIO.createPDFAndSaveToOutbound(invoice)){
                await this.invoiceService.update(invoice.id, { isGeneratedPdf: true })
            }

        } catch (error) {
            console.error(`[${LOCK_RESOURCE.PDF}] Error in handleMoveToOutboundPDF:`, error.message);
        }

    }

}
