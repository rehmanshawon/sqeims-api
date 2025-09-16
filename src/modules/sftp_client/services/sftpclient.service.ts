import { Injectable, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { SftpClientService } from "nest-sftp";
import { UtilsService } from "../../../shared/services/utils.service";


@Injectable()
export class SFTPClientService implements OnModuleInit {
  constructor(
    private readonly utilsService: UtilsService,
    private readonly sftpClient: SftpClientService,
    private readonly config: ConfigService,
  ) { }
  async onModuleInit() {
    console.log(`SFTP Client is initialized`);
  }

  async uploadSftpFile(filePath: string, destinationPath: string): Promise<string> {
    return "";
  };

  async uploadSftpBuffer(buffer: Buffer, destinationPath: string): Promise<string> {
    await this.sftpClient.upload(buffer, destinationPath);
    return `File uploaded to Sftp Client Storage with file name: ${destinationPath}`;
  }

  async downloadSftpFile(filePath: string, destinationPath: string): Promise<void> { return "" as any; }

  async downloadSftpFileAsBuffer(filePath: string): Promise<Buffer> {
    const content = await this.sftpClient.download(filePath) as Buffer;
    return content;
  }

  async listSftpFiles(directoryPath: string): Promise<{ name: string; type: string }[]> {
    return await this.sftpClient.list(directoryPath) as any;

  }

  async deleteSftpFile(filePath: string): Promise<void> {
    await this.sftpClient.delete(filePath);
    return `File deleted from Client path: ${filePath}` as any;
  }

  async getSftpFileStats(filePath: string): Promise<void> {
    const stat = await this.sftpClient.stat(filePath) as Buffer;
    return stat as any;
  }

  async existsSftp(filePath: string): Promise<any> {
    return await this.sftpClient.exists(filePath);
  }

  async ensureSftpDirectoryExists(remotePath: string): Promise<void> {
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
      console.error('Error ensuring Client directory exists:', error);

    }
  }

  async moveSftpResponseFile(fileName: string) {
    try {
      const responseFileName = this.utilsService.modifyResponseFileName(fileName);
      const basePath = this.config.get('SSH_CLIENT_BASE_PATH');
      const fromPath = `${basePath}clientOutbound/Response/${responseFileName}`;
      const toPath = `${basePath}clientOutbound/Transported/${responseFileName}`;
      //const isExistInFromPath = await this.sftpClient.exists(fromPath);
      //const isExistInToPath = await this.sftpClient.exists(toPath);
      const isExistInFromPath = await this.existsSftp(fromPath);
      const isExistInToPath = await this.existsSftp(toPath);
      if (isExistInFromPath) {
        //const fileBuffer = await this.sftpClient.download(fromPath) as Buffer;
        const fileBuffer = await this.downloadSftpFileAsBuffer(fromPath) as Buffer;
        // await this.sftpClient.upload(fileBuffer, toPath);
        // await this.sftpClient.delete(fromPath);
        await this.uploadSftpBuffer(fileBuffer, toPath);
        await this.deleteSftpFile(fromPath);
        return { status: 200, message: 'File is transported Successfully !' }
      }
      else if (isExistInToPath) return { status: 409, message: 'file is already transported !' }
      else return { status: 404, message: 'File is not processed yet !' };
    } catch (error) {
      console.error(error);
    }
  }

}
