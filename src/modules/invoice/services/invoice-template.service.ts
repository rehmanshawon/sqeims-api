import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';

import { createReadStream, existsSync } from 'fs';
import { join } from 'path';
import { access, stat } from 'fs/promises';
@Injectable()
export class InvoiceTemplateService {
    async getInvoiceTemplateFile() {
        const filePath = join(process.cwd(), 'invoice_template.xlsx');

        // Check if the file exists (a more direct way)
        if (!existsSync(filePath)) {
            throw new NotFoundException('Invoice template file not found.');
        }

        try {
            // Get file size for Content-Length header
            const { size } = await stat(filePath);

            const fileStream = createReadStream(filePath);

            // Handle potential errors
            fileStream.on('error', (error) => {
                console.error('Error reading invoice template file:', error);
                throw new InternalServerErrorException('Could not read invoice template file.');
            });
            console.log('no error so far', fileStream, size);
            return { fileStream, size };
        } catch (error) {
            // Catch and re-throw errors with more context
            console.error('Error in getInvoiceTemplateFile:', error);
            throw new InternalServerErrorException('Error processing invoice template file.');
        }
    }
}
