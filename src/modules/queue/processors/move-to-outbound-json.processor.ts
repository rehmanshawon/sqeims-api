import { Process, Processor } from "@nestjs/bull";
import { Job } from "bull";
import { QUEUE_MOVE_TO_OUTBOUND_JSON } from "../constants/scheduler.constants";
import { InvoiceService } from "src/modules/commons/invoice/services/invoice.service";
import { InvoiceIO } from "src/modules/invoice/services/invoice-io.service";
import { LOCK_RESOURCE } from "src/modules/commons/invoice/constants/lock.constants";

@Processor(QUEUE_MOVE_TO_OUTBOUND_JSON)
export class MoveToOutboundJSONProcessor {
    constructor(
        private readonly invoiceIO: InvoiceIO,
        private readonly invoiceService: InvoiceService,
    ) { }

    @Process()
    async handleMoveToOutboundJSON(job: Job<any>): Promise<void> {

        if (!job?.data) {
            console.log(`[${LOCK_RESOURCE.JSON}] Skipping job due to missing data.`);
            return;
        }

        try {
            const invoice = job.data.invoice;
            
            console.log(`[${LOCK_RESOURCE.JSON}] JSON Response Call for: ` + invoice.eInvoiceNo);

            if(await this.invoiceIO.convertIntoTextResponseOutboundJson(invoice)){
                await this.invoiceService.update(invoice.id, { isGeneratedOutboundJson: true });
            }
            
        } catch (error) {
            console.error(`[${LOCK_RESOURCE.JSON}] Error in handleMoveToOutboundJSON:`, error.message);
        }

    }
    
}
