import { Injectable, HttpStatus, UnauthorizedException } from '@nestjs/common';
import { IrbmTokenManagementService } from '../services/irbm-token-management.service';
import { HttpUtil } from '../../shared/services/http-util.service';
import { parseStringPromise } from 'xml2js';
import * as fs from 'fs';
import * as path from 'path';
import { AxiosResponse } from 'axios';
import { LoggerService } from '../../../../shared/services/logger.service';

@Injectable()
export class IrbmUtility {
  constructor(
    private readonly httpUtil: HttpUtil,
    private readonly tokenService: IrbmTokenManagementService,
    private readonly loggerService: LoggerService,
  ) { }

  private async retryWithNewToken<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data: any,
    headers: Record<string, string>,
    config: any
  ): Promise<AxiosResponse> {
    const newToken = await this.tokenService.refreshTokenWithTin(headers.TIN);
    headers['Authorization'] = `Bearer ${newToken}`;

    return await this.httpUtil.request<T>(method, url, data, headers, config);
  }

  async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any,
    headers: Record<string, string> = {},
    config?: any
  ): Promise<AxiosResponse> {

    let TempTin = headers?.onbehalfofTin;
    if(!TempTin) {
      throw new UnauthorizedException("Please provide onbehalfofTin in header when request IRBM");
    }
    console.log("TempTin----------------------->",TempTin);

    const token = await this.tokenService.getTokenWitTin(TempTin);
    headers['Authorization'] = `Bearer ${token}`;
    const response = await this.httpUtil.request<T>(method, url, data, headers, config);
    if (response.status === HttpStatus.UNAUTHORIZED) {
      return await this.retryWithNewToken<T>(method, url, data, headers, config);
    }
    return response;

  }


  async convertSignatureXmlToJson(): Promise<any> {
    try {

      const filePath = './signature.xml';
      const xml = fs.readFileSync(path.resolve(__dirname, filePath), 'utf-8');
      const result = await parseStringPromise(xml);
      return result;
    } catch (error) {
      this.loggerService.logError('Failed to convert XML to JSON: ' + error.message)
      throw new Error('Failed to convert XML to JSON: ' + error.message);
    }
  }


}
