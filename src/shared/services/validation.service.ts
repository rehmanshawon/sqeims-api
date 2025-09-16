import { HttpStatus, Injectable } from "@nestjs/common";
import { HelperConfigService } from "./helper-config.service";
import { SettingService } from "../../modules/commons/setting/services/setting.service";

@Injectable()
export class ValidationService {
  constructor(
    private readonly helperConfigService: HelperConfigService,

    private readonly settingService: SettingService,
  ) {}
  errorMessageValidation(message: string, res?: any): any {
    return res?.status(HttpStatus.OK).json({
      statusCode: HttpStatus.OK,
      message: {
        failed: [
          {
            status: "Failed",
            data: `${message}`,
          },
        ],
        sendStatus: "failed",
      },
    });
  }
}
