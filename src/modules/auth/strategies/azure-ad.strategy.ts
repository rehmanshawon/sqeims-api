import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { BearerStrategy } from 'passport-azure-ad';
import { UserService } from "src/modules/users/services/user.service";
import { HelperConfigService } from "src/shared/services/helper-config.service";

const config = {
    metadata: {
        authority: 'login.microsoftonline.com',
        discovery: '.well-known/openid-configuration',
        version: 'v2.0'
    },
    settings: {
        validateIssuer: true,
        passReqToCallback: false,
        loggingLevel: 'info'
    },
};

const EXPOSED_SCOPES = ['User.Read'];

@Injectable()
export class AzureAdStrategy extends PassportStrategy(BearerStrategy, 'azure-ad') {
    constructor(
        public readonly userService: UserService,
        public readonly helperConfigService: HelperConfigService) {
        super({
            identityMetadata: `https://${config.metadata.authority}/${helperConfigService.azureConfig.tenantId}/${config.metadata.version}/${config.metadata.discovery}`,
            issuer: `https://sts.windows.net/${helperConfigService.azureConfig.tenantId}/`,
            clientID: helperConfigService.azureConfig.clientId,
            audience: helperConfigService.azureConfig.audience,
            validateIssuer: config.settings.validateIssuer,
            passReqToCallback: config.settings.passReqToCallback,
            loggingLevel: config.settings.loggingLevel,
            scope: EXPOSED_SCOPES,
            loggingNoPII: false,
        });
    }

    async validate(profile: any): Promise<any> {
        // Profile contains user's principal information
        const user = await this.userService.findByEmail(profile?.upn);
        if (!user) {
            throw new UnauthorizedException();
        }
        return user;
    }
}