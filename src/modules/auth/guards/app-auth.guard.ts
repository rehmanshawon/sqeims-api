import { Injectable, HttpException, ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { AuthTokenCheckerService } from "src/shared/services/auth-token-checker.service";
@Injectable()
export class AppAuthGuard extends AuthGuard('jwt') {
  constructor(
    private readonly helperConfigService: HelperConfigService,
    private readonly authTokenCheckerService: AuthTokenCheckerService,
  ) {
    super();
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {


    const request = context.switchToHttp().getRequest();
    const token = request.headers.authorization?.split(' ')[1];

    // Validate token only if Azure and SAML configurations are disabled
    if (this.helperConfigService.azureConfig.isEnabled !== 'true' && this.helperConfigService.samlConfig.isEnabled !== 'true') {
      if (!token) {
        throw new UnauthorizedException('Authorization token not found');
      }

      const userAuthToken = await this.authTokenCheckerService?.findByToken(token);
      if (!userAuthToken) {
        throw new UnauthorizedException('Invalid or expired token');
      }
    }


    // List of strategies to try
    const strategies = ['jwt'];

    // Conditionally enable strategies
    if (this.helperConfigService.azureConfig.isEnabled === 'true') {
      strategies.push('azure-ad');
    }

    if (this.helperConfigService.samlConfig.isEnabled === 'true') {
      strategies.push('saml');
    }

    // Try each strategy until one succeeds
    for (const strategy of strategies) {
      const guard = new (AuthGuard(strategy))();

      try {
        const result = await guard.canActivate(context);
        if (result) {
          return true; // If a strategy succeeds, grant access
        }
      } catch (err) {
        // Ignore errors to try the next strategy
      }
    }

    // If none of the strategies work, throw UnauthorizedException
    throw new UnauthorizedException();
  }
}
