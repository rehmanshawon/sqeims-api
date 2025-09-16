import {
  Inject,
  Injectable,
  Logger,
  LoggerService,
  NestMiddleware,
} from "@nestjs/common";
import { Request, Response, NextFunction } from "express";

@Injectable()
export class RequestTimeMiddleware implements NestMiddleware {
  constructor(
    @Inject(Logger)
    private readonly logger: LoggerService,
  ) {}

  // private logger = new Logger("RequestTimeMiddleware");
  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    res.on("finish", () => {
      const elapsed = Date.now() - start;
      this.logger.log(`Request to ${req.url} took ${elapsed}ms`);
    });
    next();
  }
}
