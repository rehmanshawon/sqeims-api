import { Injectable } from '@nestjs/common';
import { FileParserService, JobData } from '../../commons/invoice/services/file-parser.service';


@Injectable()
export class ExcelUploadService {
  constructor(
    private readonly fileParserService: FileParserService
  ) { }

  async processExcel(file: Express.Multer.File) {

    try {
      await this.fileParserService.parseExcelFile(file.buffer, file.originalname);

    } catch (error) {
      console.error("Error parsing Excel file:", error);
    }
    return true;

  }
}
