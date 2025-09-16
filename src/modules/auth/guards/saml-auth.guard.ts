import { Injectable, HttpException, ExecutionContext, CanActivate, BadRequestException } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { HelperConfigService } from "src/shared/services/helper-config.service";

@Injectable()
export class SamlAuthGuard implements CanActivate {
  constructor(private readonly helperConfigService: HelperConfigService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if SAML is enabled
    const isSamlEnabled = this.helperConfigService.samlConfig.isEnabled === 'true';
    
    if (!isSamlEnabled) {
      // Return a custom error message if SAML is not enabled
      throw new BadRequestException('SAML authentication is not enabled.');
    }

    // If SAML is enabled, use the AuthGuard('saml')
    const guard = new (AuthGuard('saml'))();

    try {
      const result = await guard.canActivate(context);
      if (result) {
        return true; // If a strategy succeeds, grant access
      }
    } catch (err) {
      console.log('SamlAuthGuard error : ', err);
      throw new BadRequestException('Error while enabling Saml authentication.');
    }
  }

  async handleRequest(err: any, user: any, info: any, context: any, status: any) {
    if (err || !user) {
      console.log('SamlAuthGuard error : ', err);
      throw new HttpException(err.message, err.status);
    }
    return user;
  }
}
