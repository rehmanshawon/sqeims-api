
import { Global, Module } from "@nestjs/common";
import { SFTPClientService } from "./services/sftpclient.service";
import { SftpModule as NestSFTPModule } from "nest-sftp";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { SftpClientController } from "./controllers/sftpclient.controller";

@Global()
@Module({
    imports: [
        NestSFTPModule.forRootAsync(
            {
                useFactory: (configService: ConfigService) => {
                    console.log("SSH_CLIENT_HOST", configService.get("SSH_HOST"));
                    const result = {
                        host: configService.get("SSH_CLIENT_HOST"),
                        port: configService.get("SSH_CLIENT_PORT"),
                        username: configService.get("SSH_CLIENT_USER_NAME"),
                    };
                    if (configService.get("SFTP_CLIENT_SSH_KEY")) {
                        result["privateKey"] = atob(configService.get("SFTP_CLIENT_SSH_KEY"));
                    } else if (configService.get("SSH_CLIENT_PASSWORD")) {
                        result["password"] = configService.get("SSH_CLIENT_PASSWORD");
                    }
                    return result;
                },
                inject: [ConfigService],
                imports: [ConfigModule],
            },
            false,
        ),
    ],
    providers: [
        SFTPClientService,
    ],
    exports: [SFTPClientService],
    controllers: [SftpClientController],
})
export class SftpClientModule { }
