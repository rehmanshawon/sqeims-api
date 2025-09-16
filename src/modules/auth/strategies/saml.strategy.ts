import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-saml';
import { UserService } from "src/modules/users/services/user.service";
import { HelperConfigService } from "src/shared/services/helper-config.service";

@Injectable()
export class SamlStrategy extends PassportStrategy(Strategy) {

  constructor(
    public readonly userService: UserService,
    public readonly helperConfigService: HelperConfigService) {
      super({
        issuer: helperConfigService.samlConfig.issuer,
        callbackUrl: helperConfigService.samlConfig.callbackUrl,
        cert: helperConfigService.samlConfig.certificate,
        entryPoint: helperConfigService.samlConfig.entryPoint,
        wantAssertionsSigned: true,
      });
  }

  async validate(profile: any): Promise<any> {
    const user = await this.userService.findByEmail(profile?.nameID);
    if (!user) {
        throw new UnauthorizedException();
    }
    return user;
  }
}
