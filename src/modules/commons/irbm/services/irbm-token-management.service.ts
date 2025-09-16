import { HttpStatus, Injectable } from '@nestjs/common';
import qs from 'qs';
import { RedisCacheService } from 'src/shared/services/redis-cache.service';
import { HttpUtil } from '../../shared/services/http-util.service';
import { HelperConfigService } from '../../shared/services/helper-config.service';
import { ErrorUtils } from '../../utils/error-utils';

@Injectable()
export class IrbmTokenManagementService {
  private readonly tokenUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly grantType: string;
  private readonly scope: string;
  private readonly irbmOnBehalfOf: string;


  constructor(
    public readonly redisCacheService: RedisCacheService,
    private readonly helperConfigService: HelperConfigService,
    private readonly httpUtil: HttpUtil,
  ) {
    this.tokenUrl = `https://${this.helperConfigService.irbmConfig.baseUrl}/connect/token`;
    this.clientId = this.helperConfigService.irbmConfig.clientId;
    this.clientSecret = this.helperConfigService.irbmConfig.clientSecret;
    this.grantType = this.helperConfigService.irbmConfig.grantType;
    this.scope = this.helperConfigService.irbmConfig.scope;
    this.irbmOnBehalfOf = this.helperConfigService.irbmConfig.irbmOnBehalfOf;
  }

  async getToken(): Promise<string> {
    const cachedToken = await this.redisCacheService.get('access_token');
    if (cachedToken) {
      return cachedToken;
    }
    return this.refreshToken();
  }

  async getTokenWitTin(Tin: string): Promise<string> {
    console.log("Tin!!!!!!!!!", Tin);
    const cachedToken = await this.redisCacheService.get(`${Tin}-access_token`);
    if (cachedToken) {
      return cachedToken;
    }

    return this.refreshTokenWithTin(Tin);
  }


  async refreshTokenWithTin(Tin: string): Promise<string> {
    const requestBody = qs.stringify({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: this.grantType,
      scope: this.scope,
    });

    const response = await this.httpUtil.post<any>(
      this.tokenUrl,
      requestBody,
      {
        'Content-Type': 'application/x-www-form-urlencoded',
        'onbehalfof': Tin
      },
      null
    );
    if (response?.status === HttpStatus.OK) {
      const token = response.data.access_token;
      const expiresIn = response.data.expires_in;
      if ( expiresIn - 60){
        await this.redisCacheService.reset();
      }
      await this.redisCacheService.set(`${Tin}-access_token`, token, expiresIn - 60); // Cache token and expire it 60 seconds before actual expiry

      return token;
    }
    console.error("Error while generating irbm Token : ", response?.status, response?.data);
    ErrorUtils.throwBadRequestException("token", "Error while generating irbm Token");
  }

  async generateTokenBasedOnTIN(Tin:string): Promise<any> {
    const requestBody = qs.stringify({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: this.grantType,
      scope: this.scope,
    });
    
    const response = await this.httpUtil.post<any>(
      this.tokenUrl,
      requestBody,
      {
        'Content-Type': 'application/x-www-form-urlencoded',
        'onbehalfof': Tin 
      },
      null
    );

    if (response?.status === HttpStatus.OK) {
      const token = response.data.access_token;
      const expiresIn = response.data.expires_in;
      await this.redisCacheService.set(`${Tin}-access_token`, token, expiresIn - 60); 
      return token;
    }
    return false
  }

  async refreshToken(): Promise<string> {
    const requestBody = qs.stringify({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: this.grantType,
      scope: this.scope,
    });

    const response = await this.httpUtil.post<any>(
      this.tokenUrl,
      requestBody,
      {
        'Content-Type': 'application/x-www-form-urlencoded',
        'onbehalfof': this.irbmOnBehalfOf
      },
      null
    );

    if (response?.status === HttpStatus.OK) {
      const token = response.data.access_token;
      const expiresIn = response.data.expires_in;

      await this.redisCacheService.set(`${this.irbmOnBehalfOf}-access_token`, token, expiresIn - 60); // Cache token and expire it 60 seconds before actual expiry

      return token;
    }
    console.error("Error while generating irbm Token : ", response?.status, response?.data);
    ErrorUtils.throwBadRequestException("token", "Error while generating irbm Token");
  }
}
