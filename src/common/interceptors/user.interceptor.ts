import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { ClsService } from "nestjs-cls";
import { Observable } from "rxjs";

@Injectable()
export class UserInterceptor implements NestInterceptor {
  constructor(private readonly cls: ClsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const user = request?.user ?? null;
    this.cls.set("userId", user?.id ?? null);
    console.log(
      "userId:",
      user?.id ?? "",
      "Name:",
      user?.firstName ?? "",
      user?.lastName ?? "",
    );
    return next.handle();
  }
}
