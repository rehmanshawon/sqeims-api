import { Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UserService } from "src/modules/users/services/user.service";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { BusinessAppsService } from "src/modules/commons/business-apps/businessApps.service";
import { BusinessAppActivityService } from "src/modules/commons/business-app-activity/business-app-activity.service";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    public readonly helperConfigService: HelperConfigService,
    public readonly userService: UserService,
    public readonly businessAppsService: BusinessAppsService,
    public readonly businessAppActivityService: BusinessAppActivityService
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: helperConfigService.authConfig.jwtSecret, //jwtConstants.secret;
    });
  }

  async validate({ iat, exp, id: userId, appId, appSecret }) {
    const timeDiff = exp - iat;

    if ((timeDiff <= 0) || (!userId && !appId)) throw new UnauthorizedException();

    if (userId) {
      const user = await this.userService.findForJwt(+userId);
      if (!user) throw new UnauthorizedException();
      return user;
    } else if (appId && appSecret) {
      const businessAppDetails: any = await this.businessAppsService.findOneByAppId(appId, appSecret);
      if (!businessAppDetails) throw new UnauthorizedException()
      businessAppDetails.roles = ['SUPER_ADMIN']
      return businessAppDetails;
    }

  }
}
