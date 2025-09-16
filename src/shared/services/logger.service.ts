import { Injectable } from '@nestjs/common';
import * as winston from 'winston';
import { utilities as nestWinstonModuleUtilities } from 'nest-winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import fs from "fs";
import path from "path";

@Injectable()
export class LoggerService {
  private readonly baseTransports: winston.transport[] = [
    new DailyRotateFile({
      filename: 'logs/error/%DATE%-error.log',
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss' }),
        winston.format.json(),
        nestWinstonModuleUtilities.format.nestLike('SMARTeIS', {
          prettyPrint: true,
        }),
      ),
    }),
    new DailyRotateFile({
      filename: 'logs/info/%DATE%-info.log',
      datePattern: 'YYYY-MM-DD',
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss' }),
        winston.format.json(),
        nestWinstonModuleUtilities.format.nestLike('SMARTeIS', {
          prettyPrint: true,
        }),
      ),
    }),
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss' }),
        winston.format.simple(),
        nestWinstonModuleUtilities.format.nestLike('SMARTeIS', {
          colors: true,
          prettyPrint: true,
        }),
      ),
    }),
  ];

  private createLogger(transports: winston.transport[]): winston.Logger {
    return winston.createLogger({
      transports,
    });
  }

  private getTransports(options?: { irbm?: boolean }, level?: 'info' | 'error'): winston.transport[] {
    if (options?.irbm) {
      return [
        ...this.baseTransports,
        new DailyRotateFile({
          filename: `logs/irbm-logs/%DATE%-${level}.log`,
          datePattern: 'YYYY-MM-DD',
          level,
          format: winston.format.combine(
            winston.format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss' }),
            winston.format.json(),
            nestWinstonModuleUtilities.format.nestLike('SMARTeIS', {
              prettyPrint: true,
            }),
          ),
        }),
      ];
    }
    return this.baseTransports;
  }

  logInfo(message: string, options?: { irbm?: boolean }) {
    const logger = this.createLogger(this.getTransports(options, 'info'));
    logger.info(message);
  }

  logError(message: string, options?: { irbm?: boolean }) {
    const logger = this.createLogger(this.getTransports(options, 'error'));
    logger.error(message);
    // Save error to MySQL database
    // Code for saving to MySQL goes here
  }

  // Function to log across the project
  log(message: string, level: string = 'info') {
    const logger = this.createLogger(this.baseTransports);
    logger.log(level, message);
  }

  // Function to log each invoice
  logInvoice(invoiceId: string, message: string, lineBreak: boolean = false) {
    const sanitizedInvoiceId = invoiceId.replace(/[^a-zA-Z0-9-_]/g, '_'); // Replace special characters with an underscore
    const logDir = 'logs/invoices';
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });
    const filePath = path.join(logDir, `${sanitizedInvoiceId}.log`);
    const customFormat = winston.format.printf(({ timestamp, message }) => {
      return `[SMARTeIS] ${timestamp} ${message}`;
    });
    const transport = new winston.transports.File({
      filename: filePath,
      format: winston.format.combine(
        winston.format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss' }),
        customFormat
      ),
    });

    const logger = this.createLogger([transport]);
    if (lineBreak) logger.info('');
    logger.info(message);
  }
}
