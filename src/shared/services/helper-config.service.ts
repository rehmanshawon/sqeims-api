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

    // // return this.nodeEnv === 'development'
    // // 	? `http://localhost:${this.getString('PORT')}`
    // // 	: `${this.getString('API_SERVER_URL')}`;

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

  get authConfig() {
    return {
      jwtSecret: this.getString("JWT_SECRET_KEY"), //jwtConstants.secret
      jwtExpirationTime: this.getNumber("JWT_EXPIRATION_TIME"), //84600
    };
  }

  get appConfig() {
    return {
      port: this.getString("PORT"),
    };
  }

  get feAppConfig() {
    return {
      frontEndUrl: this.getString("FRONTEND_URL"),
    };
  }

  get azureConfig() {
    return {
      isEnabled: this.getString("AZURE_AD_ENABLED"),
      clientId: this.getString("CLIENT_ID"),
      tenantId: this.getString("TENANT_ID"),
      audience: this.getString("AUDIENCE")
    };
  }

  get samlConfig() {
    return {
      isEnabled: this.getString("SAML_ENABLED"),
      issuer: this.getString("SAML_ISSUER"),
      callbackUrl: this.getString("SAML_CALBACK_URL"),
      certificate: this.getString("SAML_CERTIFICATE"),
      entryPoint: this.getString("SAML_ENTRYPOINT")
    };
  }

  get cspConfig() {
    const httpProtocol = this.isDevelopment ? "http" : "https";
    const wsProtocol = this.isDevelopment ? "ws" : "wss";
    const cspSrc = this.getString("CSP_SRC");

    const allowedOrigins = this.cdConfig.allowedOrigins;

    let allowedOriginsArray = Array.from(allowedOrigins);
    allowedOriginsArray.push("'self'");


    let cspSrcArray = ["'self'"];
    let connectSrcArray = ["'self'"];
    if (this.getString("CSP_SRC")) {
      cspSrcArray.push(`${httpProtocol}://${cspSrc}`);
      connectSrcArray.push(`${wsProtocol}://${cspSrc}`);
    }

    const cspDirectives = {
      defaultSrc: ["'self'"], // Allows resources from the same origin
      scriptSrc: cspSrcArray, // Allows scripts from the same origin and additional trusted sources
      styleSrc: cspSrcArray, // Allows styles from the same origin and additional trusted sources
      imgSrc: allowedOriginsArray,
      fontSrc: allowedOriginsArray,
      mediaSrc: allowedOriginsArray, 
      connectSrc: connectSrcArray, 
      objectSrc: ["'none'"], // Disallows plugins like Flash, Java, etc.
      frameAncestors: ["'none'"], // Prevents the site from being framed (protects against clickjacking)
      upgradeInsecureRequests: []
    };
    return {
      cspDirectives: cspDirectives
    };
  }

  get cdConfig() {
    const allowedOrigins = new Set<string>();
    // Add the frontend URL if `cdConfig.allowedOrigins` is null or undefined
    if (this.feAppConfig.frontEndUrl) {
      allowedOrigins.add(this.feAppConfig.frontEndUrl);
    }
    // Split the `cdConfig.allowedOrigins` and add each to the Set
    if (this.getString("ALLOWED_ORIGINS")) {
      const originsArray = this.getString("ALLOWED_ORIGINS").split(',');
      originsArray.forEach(origin => allowedOrigins.add(origin.trim()));
    }
    return {
      allowedOrigins: allowedOrigins
    };
  }
}