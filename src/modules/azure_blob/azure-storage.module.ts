import { Module, DynamicModule, Provider, Global } from '@nestjs/common';
import { AzureStorageService } from './azure-storage.service';
import { AzureStorageOptions } from './azure-storage.interface';
import { ConfigModule, ConfigService } from '@nestjs/config';

@Global()
@Module({})
export class AzureStorageModule {
    static forRootAsync(): DynamicModule {
        const azureStorageOptionsProvider: Provider = {
            provide: 'AZURE_STORAGE_OPTIONS',
            useFactory: async (configService: ConfigService) => ({
                accountName: configService.get<string>('AZURE_STORAGE_ACCOUNT_NAME'),
                accountKey: configService.get<string>('AZURE_STORAGE_ACCOUNT_KEY'),
                containerName: configService.get<string>('AZURE_STORAGE_CONTAINER_NAME'),
                directoryName: configService.get<string>('ENVIRONMENT'),
            }),
            inject: [ConfigService], // Inject ConfigService here
        };

        return {
            module: AzureStorageModule,
            imports: [ConfigModule], // Import ConfigModule at the module level
            providers: [azureStorageOptionsProvider, AzureStorageService],
            exports: [AzureStorageService, 'AZURE_STORAGE_OPTIONS'],
        };
    }
}