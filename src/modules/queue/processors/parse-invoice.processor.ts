import { Job } from "bull";
import { Process, Processor } from "@nestjs/bull";
//import { ParserService } from "../services/parser.service";
import { InvoiceJobData, JobData } from "src/modules/commons/invoice/services/file-parser.service";
import { InvoiceParser } from "../../invoice/services/invoice-parser.service";
import { Source } from "src/modules/commons/invoice/entities/enum/source.enum";
import { QUEUE_SFTP_INVOICE } from "../constants/scheduler.constants";

@Processor(QUEUE_SFTP_INVOICE)
export class ParseInvoiceProcessor {

  constructor(
    private readonly parserService: InvoiceParser,
  ) { }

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
    clientOutbound: string,
    clientOutboundPdf: string,
    clientOutboundJson: string,
    azureBlob: boolean,
    interface: Source,
    originalPayloadMapper: Record<string, any>,
    department: any,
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
    jobData.clientOutbound = job?.data?.clientOutbound;
    jobData.clientOutboundPdf = job?.data?.clientOutboundPdf;
    jobData.clientOutboundJson = job?.data?.clientOutboundJson;
    jobData.client = job?.data?.client;
    jobData.fileName = job?.data?.name;
    jobData.originalPayloadMapper = job?.data?.originalPayloadMapper;
    jobData.department = job?.data?.department;
    jobData.time = new Date().getTime();
    //jobData.azureBlob = job?.data?.azureBlob;
    //console.log("41 Now parsing");
    if (job?.data?.interface === Source.AZURE) {
      jobData.inboundPath = jobData.inboundPath.replace(/^\/|\/$/g, '');
      jobData.outboundPath = jobData.outboundPath.replace(/^\/|\/$/g, '');
      jobData.logsPath = jobData.logsPath.replace(/^\/|\/$/g, '');
      jobData.processingPath = jobData.processingPath.replace(/^\/|\/$/g, '');
      jobData.backupPath = jobData.backupPath.replace(/^\/|\/$/g, '');
      jobData.archivePath = jobData.archivePath.replace(/^\/|\/$/g, '');
      jobData.clientOutbound = jobData.clientOutbound.replace(/^\/|\/$/g, '');
      jobData.clientOutboundPdf = jobData.clientOutboundPdf.replace(/^\/|\/$/g, '');
      jobData.clientOutboundJson = jobData.clientOutboundJson.replace(/^\/|\/$/g, '');
    }
    await this.parserService.parse(jobData);
    // if (jobData.azureBlob) {
    //   await this.parserService.parseBlob(jobData);
    // } else {
    //   await this.parserService.parse(jobData);
    // }
  }
}

