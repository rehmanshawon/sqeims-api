import { Controller, Post, Get, UploadedFile, Param, Res, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AzureStorageService } from './azure-storage.service';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { Response } from 'express';

@Controller('storage')
export class AzureStorageController {
    constructor(private readonly azureStorageService: AzureStorageService) { }

    @Post('upload')
    @UseInterceptors(
        FileInterceptor('file', {
            storage: diskStorage({
                destination: './uploads',  // Local temporary storage
                filename: (req, file, cb) => {
                    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
                    const ext = extname(file.originalname);
                    const fileName = `${uniqueSuffix}${ext}`;
                    cb(null, fileName);
                },
            }),
        }),
    )
    async uploadFile(@UploadedFile() file: Express.Multer.File) {
        const filePath = `./uploads/${file.filename}`;
        return await this.azureStorageService.uploadFile(filePath, "");
    }

    @Get('download/:filename')
    async downloadFile(@Param('filename') filename: string, @Res() res: Response) {
        const filePath = `./downloads/${filename}`;  // Temporary download path
        await this.azureStorageService.downloadFile(filename, filePath);
        res.download(filePath);  // Serve the downloaded file
    }
}
