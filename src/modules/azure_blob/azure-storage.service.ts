import { Inject, Injectable } from '@nestjs/common';
import { BlobServiceClient, StorageSharedKeyCredential } from '@azure/storage-blob';
import { AzureStorageOptions } from './azure-storage.interface';
import * as fs from 'fs';
import * as path from 'path';
import { JobData } from '../commons/invoice/services/file-parser.service';
import { SftpFile, StorageService } from '../storage_adapter/storage.interface';

@Injectable()
export class AzureStorageService implements StorageService {
    private blobServiceClient: BlobServiceClient;
    private containerClient: any;
    private directoryName: any;

    constructor(@Inject('AZURE_STORAGE_OPTIONS') private options: AzureStorageOptions,) {

        const sharedKeyCredential = new StorageSharedKeyCredential(this.options.accountName, this.options.accountKey);
        this.blobServiceClient = new BlobServiceClient(
            `https://${this.options.accountName}.blob.core.windows.net`,
            sharedKeyCredential
        );

        this.containerClient = this.blobServiceClient.getContainerClient(this.options.containerName);
        this.directoryName = this.options.directoryName;
    }

    // Acquire lease on blob
    private async acquireLease(blobPath: string, duration: number = 60): Promise<string> {
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);
        const leaseClient = blockBlobClient.getBlobLeaseClient();
        const leaseResponse = await leaseClient.acquireLease(duration);
        return leaseResponse.leaseId;
    }

    // Release lease on blob
    private async releaseLease(blobPath: string, leaseId: string): Promise<void> {
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);
        const leaseClient = blockBlobClient.getBlobLeaseClient();
        await leaseClient.releaseLease();
    }

    async ensureDirectoryExists(directoryPath: string): Promise<void> {
        try {
            // Ensure container exists
            const containerExists = await this.containerClient.exists();
            if (!containerExists) {
                await this.containerClient.create();
            }

            // Normalize and split directory path by "/" to create "folders"
            const directories = directoryPath.split('/').filter(dir => dir.length > 0);
            let currentPath = '';

            for (const dir of directories) {
                currentPath = currentPath ? `${currentPath}/${dir}` : dir;

                // "Directory marker" blob to represent the directory
                const directoryBlob = this.containerClient.getBlockBlobClient(`${currentPath}/`);

                // Check if the marker blob already exists, if not, create it
                const blobExists = await directoryBlob.exists();
                if (!blobExists) {
                    // Use an empty content buffer for the "directory marker" blob
                    await directoryBlob.upload('', 0);
                }
            }
        } catch (error) {
            console.error("Error ensuring Azure directory exists:", error);
            throw error;
        }
    }

    // Upload a file
    async uploadFile(filePath: string, destinationPath: string): Promise<string> {
        const blobName = path.join(destinationPath, path.basename(filePath)); // Construct blob name with directory
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobName.replace(/^\/|\/$/g, ''));
        // Acquire a lease
        const leaseId = await this.acquireLease(blobName);
        try {
            const uploadBlobResponse = await blockBlobClient.uploadFile(filePath, {
                conditions: { leaseId }
            });
            return blobName;
        } finally {
            // Release the lease
            await this.releaseLease(blobName, leaseId);
        }

    }

    // New function to upload a buffer to Azure Blob Storage
    async uploadBuffer(buffer: Buffer, destinationPath: string): Promise<string> {
        //const blobNameWithDir = path.join(jobData, blobName); // Construct blob name with directory
        // console.log('move path', toPath);
        const blockBlobClient = this.containerClient.getBlockBlobClient(destinationPath.replace(/^\/|\/$/g, ''));

        try {
            // Upload the buffer data to Azure Blob Storage
            const uploadBlobResponse = await blockBlobClient.uploadData(buffer);
            return `File uploaded to Azure Blob Storage with blob name: ${destinationPath}`;
        } catch (error) {
            console.error("Error uploading buffer to Azure Blob Storage:", error);
            throw new Error("Failed to upload buffer to Azure Blob Storage");
        }
    }


    // Download a file
    // async downloadFile(blobName: string, downloadFilePath: string): Promise<string> {
    async downloadFile(filePath: string, destinationPath: string): Promise<void> {
        const blobNameWithDir = path.join(this.directoryName, filePath); // Construct blob name with directory
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobNameWithDir);

        // Acquire a lease
        const leaseId = await this.acquireLease(blobNameWithDir);

        try {
            const downloadBlockBlobResponse = await blockBlobClient.download(0, undefined, {
                conditions: { leaseId }
            });
            const downloaded = await this.streamToFile(downloadBlockBlobResponse.readableStreamBody, destinationPath);
            return downloaded as any;
        } finally {
            // Release the lease
            await this.releaseLease(blobNameWithDir, leaseId);
        }
    }

    // Download a file and return it as a Buffer
    async downloadFileAsBuffer(filePath: string): Promise<Buffer> {
        // Construct blob name with directory
        const blockBlobClient = this.containerClient.getBlockBlobClient(filePath.replace(/^\/|\/$/g, ''));

        // Download blob content as a readable stream
        const downloadBlockBlobResponse = await blockBlobClient.download(0);

        // Convert the readable stream to a Buffer
        const buffer = await this.streamToBuffer(downloadBlockBlobResponse.readableStreamBody);
        return buffer;
    }

    // Helper function to write stream to file
    private async streamToFile(readableStream, filePath): Promise<string> {
        return new Promise((resolve, reject) => {
            const writeStream = fs.createWriteStream(filePath);
            readableStream.pipe(writeStream);
            writeStream.on('finish', () => {
                resolve(filePath);
            });
            writeStream.on('error', reject);
        });
    }

    // Helper function to convert readable stream to buffer
    private async streamToBuffer(readableStream: NodeJS.ReadableStream): Promise<Buffer> {
        return new Promise((resolve, reject) => {
            const chunks: Uint8Array[] = [];
            readableStream.on("data", (data) => {
                chunks.push(data);
            });
            readableStream.on("end", () => {
                resolve(Buffer.concat(chunks));
            });
            readableStream.on("error", reject);
        });
    }

    // List files in a specified directory
    async listFiles(directoryPath: string): Promise<SftpFile[]> {
        const files: SftpFile[] = [];
        const prefix = directoryPath.replace(/^\/|\/$/g, ''); // Normalize the directory path (remove leading/trailing slashes)
    
        for await (const blob of this.containerClient.listBlobsFlat({ prefix })) {
            const relativePath = blob.name.substring(prefix.length).replace(/^\/|\/$/g, ''); // Trim prefix and slashes
            if (!relativePath.includes('/') && !path.basename(blob.name).startsWith('.')) {
                // Exclude files starting with a dot
                files.push({
                    name: path.basename(blob.name),
                    type: blob.properties.blobType,
                    size: blob.properties.contentLength || 0, // Extract size if available
                });
            }
        }
    
        console.log('from blob service', files);
        return files;
    }
    

    async deleteFile(filePath: string): Promise<void> {
        return await this.deleteBlob(filePath.replace(/^\/|\/$/g, ''));
    }
    // Delete a blob with lease
    async deleteBlob(blobPath: string): Promise<void> {
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath.replace(/^\/|\/$/g, ''));

        // Acquire a lease
        const leaseId = await this.acquireLease(blobPath);

        try {
            await blockBlobClient.delete({
                conditions: { leaseId }
            });
            return `Blob deleted from path: ${blobPath}` as any;
        } finally {
            // Release the lease
            await this.releaseLease(blobPath, leaseId);
        }
    }

    async getFileStats(filePath: string): Promise<void> {
        const stats: { size: number; modifyTime: Date; contentType: string } = await this.getBlobStats(filePath.replace(/^\/|\/$/g, ''));
        return stats as any;

    }
    // Retrieve blob metadata and properties (similar to stat in SFTP)
    async getBlobStats(blobPath: string): Promise<{ size: number; modifyTime: Date; contentType: string }> {
        // Construct the full path to the blob
        //const blobNameWithDir = path.join(this.directoryName, blobPath);
        const blockBlobClient = this.containerClient.getBlockBlobClient(blobPath);

        try {
            // Get the blob properties
            const properties = await blockBlobClient.getProperties();

            // Return the relevant properties in a format similar to SFTP's stat
            return {
                size: properties.contentLength || 0, // Blob size in bytes
                modifyTime: properties.lastModified || new Date(0), // Last modified date
                contentType: properties.contentType || 'unknown', // Content type of the blob
            };
        } catch (error) {
            console.error("Error retrieving blob properties:", error);
            throw new Error(`Failed to retrieve blob properties for path: ${blobPath}`);
        }
    }

    async exists(filePath: string): Promise<boolean> {
        const blobClient = this.containerClient.getBlobClient(filePath.replace(/^\/|\/$/g, ''));

        try {
            // Check if blob exists by trying to get its properties
            await blobClient.getProperties();
            return true;
        } catch (error) {
            if (error.statusCode === 404) {
                // Blob does not exist
                return false;
            } else {
                // Re-throw if it's a different error
                throw error;
            }
        }
    }


}
