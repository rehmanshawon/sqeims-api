import { Module, DynamicModule, Global, OnModuleInit } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { STORAGE_SERVICE } from './storage.interface';
import { SftpService } from '../sftp/services/sftp.service';
import { AzureStorageService } from '../azure_blob/azure-storage.service';
import { AzureStorageModule } from '../azure_blob/azure-storage.module';
import { SftpModule } from '../sftp/sftp.module';
import { SftpProcessService } from '../sftp/services/sftp-process.service';
//import { StorageController } from './storage.controller';

@Global()
@Module({})
export class StorageAdapterModule {
    private static providerSettings: { loadedProvider: string; manual_upload: string; client_sftp: string } = {
        loadedProvider: 'azure',
        manual_upload: 'false',
        client_sftp: 'false'
    };


    static forRootAsync(): DynamicModule {
        const provider = process.env.STORAGE_PROVIDER || 'azure'; // Default to 'azure'
        this.providerSettings.loadedProvider = process.env.STORAGE_PROVIDER || 'azure'; // Default to 'azure'
        this.providerSettings.manual_upload = process.env.MANUAL_UPLOAD || 'false';
        this.providerSettings.client_sftp = process.env.CLIENT_SFTP || 'false';

        console.log(`Initializing StorageAdapterModule with provider: ${provider}`);

        let imports = [];
        let serviceProvider;

        if (provider === 'azure') {
            imports = [AzureStorageModule.forRootAsync()];
            serviceProvider = {
                provide: STORAGE_SERVICE,
                useExisting: AzureStorageService, // Use the AzureStorageService directly
            };
        } else if (provider === 'sftp') {
            imports = [SftpModule];
            serviceProvider = {
                provide: STORAGE_SERVICE,
                useExisting: SftpService, SftpProcessService, // Ensure SftpService is correctly defined
            };
        } else {
            throw new Error(`Unsupported storage provider: ${provider}`);
        }

        return {
            module: StorageAdapterModule,
            imports: [ConfigModule, ...imports], // Ensure modules are imported correctly
            providers: [serviceProvider],
            exports: [STORAGE_SERVICE],
            //controllers: [StorageController],
        };
    }

    static getLoadedProvider() {
        console.log("provider", this.providerSettings);
        return this.providerSettings;
    }
}
