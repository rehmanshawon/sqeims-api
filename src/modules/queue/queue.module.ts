import { Global, Module, forwardRef } from "@nestjs/common";
import { BullModule } from '@nestjs/bull';
// import { ConfigService } from '@nestjs/config';
// import { SchedulerService } from './services/scheduler.service';
import { InvoiceModule } from '../invoice/invoices.module';
import { ParseInvoiceProcessor } from './processors/parse-invoice.processor';
import { SftpProcess } from "../sftp/entities/sftp-process.entity";
import { TypeOrmModule } from "@nestjs/typeorm";
import { SftpProcessService } from "../sftp/services/sftp-process.service";
import { QUEUE_SFTP_INVOICE, QUEUE_MOVE_TO_OUTBOUND, QUEUE_MOVE_TO_OUTBOUND_JSON, QUEUE_MOVE_TO_OUTBOUND_PDF } from "./constants/scheduler.constants";
import { MoveToOutboundProcessor } from './processors/move-to-outbound.processor';
import { MoveToOutboundPDFProcessor } from "./processors/move-to-outbound-pdf.processor";
import { MoveToOutboundJSONProcessor } from "./processors/move-to-outbound-json.processor";


@Global()
@Module({
    imports: [
        // forwardRef(() => SftpModule),
        TypeOrmModule.forFeature([SftpProcess]),
        BullModule.registerQueue({
            name: QUEUE_SFTP_INVOICE,
        }),
        BullModule.registerQueue({
            name: QUEUE_MOVE_TO_OUTBOUND,
        }),
        BullModule.registerQueue({
            name: QUEUE_MOVE_TO_OUTBOUND_PDF,
        }),
        BullModule.registerQueue({
            name: QUEUE_MOVE_TO_OUTBOUND_JSON,
        }),
        InvoiceModule,
    ],
    providers: [ ParseInvoiceProcessor, MoveToOutboundProcessor, SftpProcessService, MoveToOutboundPDFProcessor, MoveToOutboundJSONProcessor ],
    exports: [BullModule],
})
export class QueueModule { }
