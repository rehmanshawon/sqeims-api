import { Injectable } from "@nestjs/common";
import { HelperConfigService } from "./helper-config.service";
import { SettingService } from "../../modules/commons/setting/services/setting.service";
import puppeteer, { PDFOptions } from "puppeteer";

@Injectable()
export class UtilsService {
  constructor(
    private readonly helperConfigService: HelperConfigService,

    private readonly settingService: SettingService,
  ) {}
  getFullMonth(monthNo: number): string {
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    return months[monthNo];
  }

   modifyFilename(filename: string): {baseName: string, extension: string} {
    const lastDotIndex = filename.lastIndexOf('.');
    const baseName = filename.substring(0, lastDotIndex);
    const extension = filename.substring(lastDotIndex + 1);
    return {baseName,extension};
  }

  isJsonParsable(str:string):boolean {
    try {
        JSON.parse(str);
        return true;
    } catch (e) {
        return false;
    }
  }
    async buildPdf(content:string, pdfOptions:PDFOptions):Promise<Buffer> {
      const executablePath = puppeteer.executablePath();
      console.log(`***************** executablePath:>`,executablePath)
      const browser = await puppeteer.launch({ headless: true});
      const page = await browser.newPage();
      await page.setContent(content);
      await page.setDefaultNavigationTimeout(0);
      const pdfBuffer = await page.pdf(pdfOptions);
      await browser.close();
      return pdfBuffer;
    }

    modifyResponseFileName(filename) {
      const lastDotIndex = filename.lastIndexOf('.');
      const name = filename.substring(0, lastDotIndex); // Get the name part
      const extension = filename.substring(lastDotIndex + 1); // Get the extension
      const modifiedName = `${name}_response`; // Add "_response" to the name

      // Reassemble the new filename
      return `${modifiedName}.${extension}`;
    }
}
