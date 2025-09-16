import { configDotenv } from "dotenv";
configDotenv();
export const QUEUE_SFTP_INVOICE = `${process.env.ENVIRONMENT}:sftp_read_file_queue`
export const QUEUE_MOVE_TO_OUTBOUND = `${process.env.ENVIRONMENT}:move_process_to_outbound_queue`
export const QUEUE_MOVE_TO_OUTBOUND_PDF = `${process.env.ENVIRONMENT}:move_process_to_outbound_pdf_queue`
export const QUEUE_MOVE_TO_OUTBOUND_JSON = `${process.env.ENVIRONMENT}:move_process_to_outbound_json_queue`


