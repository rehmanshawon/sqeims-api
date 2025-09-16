import { configDotenv } from "dotenv";
configDotenv();
export const QUEUE_INVOICE_CREATE = `${process.env.ENVIRONMENT}:QUEUE_INVOICE_CREATE`
export const QUEUE_INVOICE_ACCEPTED = `${process.env.ENVIRONMENT}:QUEUE_INVOICE_ACCEPTED`

export const QUEUE_IRBM_RETRY = `${process.env.ENVIRONMENT}:QUEUE_IRBM_RETRY`
export const QUEUE_IRBM_VALIDATE = `${process.env.ENVIRONMENT}:QUEUE_IRBM_VALIDATE`

export const QUEUE_EMAIL= `${process.env.ENVIRONMENT}:QUEUE_EMAIL`
