import { InjectQueue } from "@nestjs/bull";
import { Injectable, OnModuleInit } from "@nestjs/common";
import { Queue } from "bull";
import { SftpClientService } from "nest-sftp";
import { QUEUE_SFTP_INVOICE } from "src/modules/queue/constants/scheduler.constants";
import { SftpFile, StorageService } from "src/modules/storage_adapter/storage.interface";

@Injectable()
export class SftpService implements OnModuleInit, StorageService {
  constructor(
    @InjectQueue(QUEUE_SFTP_INVOICE) private queue: Queue,
    private readonly sftpClient: SftpClientService,
  ) { }
  async onModuleInit() {
    if (this.queue.client.status === "ready") {
      console.log(`Queue [${QUEUE_SFTP_INVOICE}] is initialized`);
    }
  }

  async uploadFile(filePath: string, destinationPath: string): Promise<string> {
    return "";
  };

  async uploadBuffer(buffer: Buffer, destinationPath: string): Promise<string> {
    await this.sftpClient.upload(buffer, destinationPath);
    return `File uploaded to Sftp Storage with file name: ${destinationPath}`;
  }

  async downloadFile(filePath: string, destinationPath: string): Promise<void> { return "" as any; }

  async downloadFileAsBuffer(filePath: string): Promise<Buffer> {
    const content = await this.sftpClient.download(filePath) as Buffer;
    return content;
  }

  async listFiles(directoryPath: string): Promise<SftpFile[]> {
    const files = await this.sftpClient.list(directoryPath);
    return files as SftpFile[]; // Explicitly cast to the correct type

  }

  async deleteFile(filePath: string): Promise<void> {
    await this.sftpClient.delete(filePath);
    return `File deleted from path: ${filePath}` as any;
  }

  async getFileStats(filePath: string): Promise<void> {
    const stat = await this.sftpClient.stat(filePath) as Buffer;
    return stat as any;
  }

  async exists(filePath: string): Promise<any> {
    return await this.sftpClient.exists(filePath);
  }

  async ensureDirectoryExists(remotePath: string): Promise<void> {
    try {
      const client = await this.sftpClient.client();
      const directories = remotePath.split('/').filter(dir => dir.length > 0);
      let currentPath = '';

      for (const dir of directories) {
        currentPath += `/${dir}`;
        try {
          await client.stat(currentPath);
        } catch (error) {
          if ([2, 'ENOENT'].includes(error.code)) { // No such file or directory
            await client.mkdir(currentPath);
          } else {
            throw error;
          }
        }
      }
    } catch (error) {
      console.error('Error ensuring directory exists:', error);

    }
  }

}
