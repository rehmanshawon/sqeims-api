import { ExecutionContext, Injectable } from "@nestjs/common";
import { ACGuard } from "nest-access-control";

@Injectable()
export class PermissionControlGuard extends ACGuard {
    async canActivate(context: ExecutionContext): Promise<boolean> {
        const handleError = (error) => {
            console.log(error);
            return false;
        }
        return super.canActivate(context).catch((error)=>handleError(error));
    }
}
