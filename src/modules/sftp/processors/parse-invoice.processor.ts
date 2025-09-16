import { Job } from "bull";
import { QUEUE_SFTP_INVOICE } from "src/modules/queue/constants/scheduler.constants";
import { Process, Processor } from "@nestjs/bull";
import { ParserService } from "../services/parser.service";
import { InvoiceJobData, JobData } from "src/modules/commons/invoice/services/file-parser.service";

@Processor(QUEUE_SFTP_INVOICE)
export class ParseInvoiceProcessor {

  constructor(
    private readonly parserService: ParserService,
  ) {}
  
  @Process()
  async parse(job: Job<{ 
    client: string,
    name: string,
    inbound: string,
    outbound: string,
    logs: string,
    processing: string,
    backup: string,
    archive: string,
    originalPayloadMapper: Record<string, any>,
  }>) {
    const jobData = new JobData();
    jobData.invoices = new Map<string, InvoiceJobData>();
    jobData.logs = '';
    jobData.jobId = String(job?.id);
    jobData.inboundPath = job?.data?.inbound;
    jobData.outboundPath = job?.data?.outbound;
    jobData.logsPath = job?.data?.logs;
    jobData.processingPath = job?.data?.processing;
    jobData.backupPath = job?.data?.backup;
    jobData.archivePath = job?.data?.archive;
    jobData.client = job?.data?.client;
    jobData.fileName = job?.data?.name;
    jobData.originalPayloadMapper = job?.data?.originalPayloadMapper;
    jobData.time = new Date().getTime();
    await this.parserService.parse(jobData)
  }
}

