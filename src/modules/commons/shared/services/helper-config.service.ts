import { Injectable } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";

@Injectable()
export class HelperConfigService {
  constructor(private configService: ConfigService) { }

  get isDevelopment(): boolean {
    return this.nodeEnv === "development";
  }

  get isProduction(): boolean {
    return this.nodeEnv === "production";
  }

  public getNumber(key: string, defaultValue?: number): number {
    return Number(this.configService.get(key, defaultValue)?.trim());
  }

  public getBoolean(key: string, defaultValue?: boolean): boolean {
    const value = this.configService.get(key, defaultValue)?.trim();
    return value && value == "true" ? true : false;
  }

  public getString(key: string, defaultValue?: string): string {
    const value = this.configService.get(key, defaultValue)?.trim();
    if (!value) {
      return;
    }
    return value.toString().replace(/\\n/g, "\n");
  }

  get nodeEnv(): string {
    return this.getString("NODE_ENV");
  }

  get fallbackLanguage(): string {
    return this.getString("FALLBACK_LANGUAGE").toLowerCase();
  }

  get server(): string {
    console.log(
      "${this.getString(API_SERVER_URL)}",
      this.getString("API_SERVER_URL"),
    );
    console.log("this.nodeEnv", this.nodeEnv);
    return `${this.getString("API_SERVER_URL")}`;
  }

  public irbmServer(): string {
    console.log('====this.nodeEnv===', this.nodeEnv);
    console.log('====this.getString("DEV_IRBM_API_SERVER_URL")===', this.getString("DEV_IRBM_API_SERVER_URL"));
    console.log('====this.getString("PROD_IRBM_API_SERVER_URL")===', this.getString("PROD_IRBM_API_SERVER_URL"));

    const APP_URL =
      this.nodeEnv === "development"
        ? `${this.getString("DEV_IRBM_API_SERVER_URL")}`
        : `${this.getString("PROD_IRBM_API_SERVER_URL")}`;
    return APP_URL;
  }

  get appConfig() {
    return {
      port: this.getString("PORT"),
    };
  }

  get irbmConfig() {
    return {
      irbmOnBehalfOf: this.getString("IRBM_ONBEHALFOF"),
      baseUrl: this.getString("IRBM_BASE_URL"),
      clientId: this.getString("IRBM_CLIENT_ID"),
      clientSecret: this.getString("IRBM_CLIENT_SECRET"),
      grantType: this.getString("IRBM_GRANT_TYPE"),
      scope: this.getString("IRBM_SCOPE"),
      privateKey: this.getString("IRBM_PRIVATE_KEY"),
      certificate: this.getString("IRBM_CERTIFICATE"),
    };
  }

  get manualUploadBackupPath(){
    return {
      backupPath: this.getString("SSH_MANUAL_UPLOAD_BACKUP_PATH")
    }
  }
}
