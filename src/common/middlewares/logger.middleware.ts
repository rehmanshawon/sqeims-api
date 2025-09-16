import { Injectable, NestMiddleware } from "@nestjs/common";
import { Request, Response, NextFunction } from "express";

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  constructor(
    // private readonly logger: Logger,
  ) {}
  use(req: Request, res: Response, next: NextFunction) {
    console.log(
      new Date() + " : " + req.headers["x-forwarded-for"] + " : API >> ",
      req.method,
      req.headers["x-forwarded-proto"],
      req?.originalUrl ? req.originalUrl : " originalUrl not found referer",
    );

    // this.logger.log(
    //   new Date() + " : " + req.headers["x-forwarded-for"] + " : API >> " + ' '+
    //   req.method + ' '+
    //   req.headers["x-forwarded-proto"] + ' '+
    //   req?.originalUrl ? req.originalUrl : " originalUrl not found referer",
    //   LoggerMiddleware.name

    // );
    // console.log( new Date() + ' : Request ip : ',req.ip)
    next();
  }
}
