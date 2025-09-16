import {
  BadRequestException,
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from "@nestjs/common";
import { Observable, map } from "rxjs";
import {
  xmlRegexp,
  mime,
  processXml,
  sendErrorResponse,
  convertToXml,
} from "../functions/xml-interceptor.func";
import { XmlTransformerMetadataKey } from "../decorators/xml-transformer.decorator";
import { Reflector } from "@nestjs/core";
import { Utility } from "../utils/utility";

@Injectable()
export class GlobalInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
  ) {}

  async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<any>> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest<Request>();    
    
    if (this.isXmlRequest(context)) {
      await this.handleXmlRequest(context, next);
    }

    if (Utility.isEInvoiceRequest(request.url, request.method)) {
      this.validateEInvoiceNo(context);
    }

    return next.handle().pipe(
      map((data) => (this.isXmlRequest(context) ? convertToXml(data) : data))
    );
  }

  isXmlRequest(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();

    return xmlRegexp.test(mime(request));
  }

  private async handleXmlRequest(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<void> {
    const httpContext = context.switchToHttp();
    const request = httpContext.getRequest();
    const response = httpContext.getResponse();

    const parsedXml = await processXml(request);
    if (!parsedXml?.root) {
      return sendErrorResponse(
        {
          message: "Please enter a root element in xml",
          error: "Bad Request",
          statusCode: 400,
        },
        next,
        response,
      );
    } else if (parsedXml?.root?.error) {
      return sendErrorResponse(
        {
          message: "Please enter valid xml",
          error: "Bad Request",
          statusCode: 400,
        },
        next,
        response,
      );
    } else {
      const transformFunction =
        this.reflector.get<Function>(
          XmlTransformerMetadataKey,
          context.getHandler(),
        ) ||
        ((data: any) => {
          console.warn(
            "Dear developer, please add a transformer. In xml type conversion do not work automatically. You will find example in invoice create controller method.",
          );
          return data;
        });
      request.body = transformFunction(parsedXml?.root);
    }
  }

  private validateEInvoiceNo(context: ExecutionContext): void {
    const request = context.switchToHttp().getRequest();
    if (!this.isValidEInvoiceNo(request.body.eInvoiceNo)) {
      throw new BadRequestException(
        "The e-Invoice number is not in standard format.",
      );
    }
  }

  private isValidEInvoiceNo(eInvoiceNo: any): boolean {
    const isString = typeof eInvoiceNo === "string";
    const regex = /^(?=.*\d)[a-zA-Z0-9-/]*$/; // Only number or combination of text and number;
    if (!eInvoiceNo || !isString || !regex.test(eInvoiceNo)) {
      return false;
    }
    return true;
  }
}
