// storage.interface.ts

export const STORAGE_SERVICE = 'STORAGE_SERVICE';

export interface StorageService {
    uploadFile(filePath: string, destinationPath: string): Promise<string>;
    uploadBuffer(buffer: Buffer, destinationPath: string): Promise<string>;
    downloadFile(filePath: string, destinationPath: string): Promise<void>;
    downloadFileAsBuffer(filePath: string): Promise<Buffer>;
    listFiles(directoryPath: string): Promise<SftpFile[]>;
    deleteFile(filePath: string): Promise<void>;
    getFileStats(filePath: string): Promise<void>;
    exists(filePath: string): Promise<boolean>;
    ensureDirectoryExists(remotePath: string): Promise<void>;
}

export interface SftpFile {
    name: string;
    type: string; // '-' for file, 'd' for directory, etc.
    size: number;
}
