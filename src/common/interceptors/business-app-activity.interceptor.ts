import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable } from "rxjs";
import { BusinessAppActivityService } from "src/modules/commons/business-app-activity/business-app-activity.service";
import { BusinessAppsService } from "src/modules/commons/business-apps/businessApps.service";

@Injectable()
export class BusinessAppActivityInterceptor implements NestInterceptor {
  constructor(
    private readonly businessAppActivityService: BusinessAppActivityService,
    private readonly businessAppsService: BusinessAppsService,
  ) { }

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<any>> {
    const request = context.switchToHttp().getRequest();
    const payload = context.getArgs();
    const businessAppDetails = payload[0]?.user;

    if(businessAppDetails?.appId){
      const lastActivity = await this.businessAppsService.findLastActivityAgainistBusinessApp(businessAppDetails?.appId, businessAppDetails?.appSecret, request.url)
      if ( !businessAppDetails?.businessApp[0] || !lastActivity?.businessApp[0] ||
        lastActivity?.businessApp[0]?.countStartedAt.getTime() + lastActivity?.businessApp[0]?.duration < Date.now()
      ) {
        await this.businessAppActivityService.create(businessAppDetails, request.url)
      } else this.businessAppActivityService.countUpdate(lastActivity)
    }

    return next.handle();
  }
}
