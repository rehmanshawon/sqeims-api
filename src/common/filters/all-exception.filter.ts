import {
  Catch,
  ExceptionFilter,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
  UnauthorizedException,
} from "@nestjs/common";
import { Request, Response } from "express";
import {
  xmlRegexp,
  mime,
  convertToXml,
} from "../functions/xml-interceptor.func";
import { AuditTrailService } from "src/modules/commons/audit/services/audit.service";
import { IValidationException } from "../exceptions/IValidation.exception";
import { HelperConfigService } from "src/shared/services/helper-config.service";
import { ActionType } from "src/modules/commons/audit/constants/action-type";

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  constructor(
    private readonly auditService: AuditTrailService,
    private readonly helperConfigService: HelperConfigService
  ) { }

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const [req] = host.getArgs();
    // console.log("--------exception Start-----------")
    // console.log(exception)
    // console.log("---------exception END----------")
    // console.log("--------request Start-----------")
    // console.log(request)
    // console.log("---------request END----------")
    let validationErr : any;
    if (exception instanceof IValidationException) {
      validationErr = exception.validationErrors;
    }

    exception = await this.auditService.handleValidationExceptions(exception, request);

    const errorMsg =
      exception instanceof HttpException
        ? exception.getResponse()
        : "Internal server error!";

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    let message =
      typeof errorMsg === "object" &&
        errorMsg !== null &&
        errorMsg.hasOwnProperty("message")
        ? errorMsg["message"]
        : errorMsg;

    const statusCode = status || HttpStatus.INTERNAL_SERVER_ERROR;

    // SAML UnauthorizedException handling
    if (
      (exception instanceof UnauthorizedException || (exception instanceof HttpException && exception.getStatus() === HttpStatus.UNAUTHORIZED))
      && request.url === '/auth/saml/callback') {
      // Redirect to front-end login page
      const redirectUrl = this.helperConfigService.feAppConfig.frontEndUrl + '/user/login?message=Unauthorized User';
      return response.redirect(redirectUrl);
    }

    if (
      req?.route?.path == "/media/upload" &&
      statusCode === HttpStatus.PAYLOAD_TOO_LARGE &&
      message == "File too large"
    ) {
      message = "Image size exceeded, Image size must be less than 2 MB";
    }

    const error: any = {
      statusCode,
      timestamp: new Date().toISOString(),
      path: request.url,
      message:
        statusCode === HttpStatus.INTERNAL_SERVER_ERROR
          ? "Internal server error!"
          : message,
    };
    if (errorMsg && errorMsg[0]) {
      if (errorMsg[0].eInvoiceNo) error.eInvoiceNo = errorMsg[0].eInvoiceNo;
      if (errorMsg[0].eInvoiceDate) error.eInvoiceDate = errorMsg[0].eInvoiceDate;
      if (errorMsg[0].eInvoiceTime) error.eInvoiceTime = errorMsg[0].eInvoiceTime;
      if (errorMsg[0].message) error.message = [errorMsg[0].message]
    }

    const msg = `PATH: ${error.path}; STATUS: ${error.statusCode}; ERROR: ${message}`;

    Logger.error(msg);

    console.error("-----------------------Exception----------------------");
    console.error(`Request URL: ${request.url}`);
    console.error(`HTTP Method: ${request.method}`);
    console.error(`Status Code: ${statusCode}`);
    console.error(`Exception: ${exception}`, exception);
    if (exception instanceof HttpException) {
      console.error("Message:", exception.getResponse());
    }
    // Log stack trace if available
    if (exception instanceof Error) {
      console.error("Stack Trace:", exception.stack);
    }
    console.error("----------------- End of Exception -----------------");

    if (xmlRegexp.test(mime(request))) {
      response.set("Content-Type", "text/xml");
      if (request.body.rootError) {
        error.message = [request.body.rootError];
      }
      response.status(statusCode).send(convertToXml(error));
    } else {
      response.status(statusCode).json(error);
    }

    this.auditService.saveFailedResponseLogInAuditTable(request, error, ActionType.MODIFY, validationErr)
  }
}
