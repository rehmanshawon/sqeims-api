import { Injectable, HttpStatus } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { firstValueFrom } from 'rxjs';
import { AxiosRequestConfig, AxiosResponse } from 'axios';
import { LoggerService } from '../../../../shared/services/logger.service';

@Injectable()
export class HttpUtil {
  constructor(
    private readonly httpService: HttpService,
    private readonly loggerService: LoggerService,
  ) { }

  async request<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    data?: any,
    headers: Record<string, string> = {},
    config?: AxiosRequestConfig
  ): Promise<AxiosResponse> {
    try {
      // console.log("==============request S=================")
      // console.log(method, url)
      // console.log('----------')
      // console.log(headers)
      // console.log('----------')
      // console.log(data)
      // console.log("==============request E=================")
      if (data) {
        const eInvoiceNo = data?.documents?.[0]?.codeNumber;
        this.loggerService.logInfo(`Making request to IRBM for: ${eInvoiceNo} **************`)
      }

      const response: AxiosResponse<T> = await firstValueFrom(
         this.httpService.request<T>({
          method,
          url,
          data,
          headers,
          ...config,
          validateStatus: (status) => {
            // Accept all status codes to avoid throwing errors for 400 and 404
            return true;
          }
        })
      );
      
      // console.log("==============response S=================")
      // console.log(response)
      // console.log("==============response E=================")
      // Handle the response based on the status code
      if (response.status >= 200 && response.status < 300) {
        // Handle 20X OK
        return response;
      } else if (response.status === HttpStatus.UNAUTHORIZED) {
        // Handle 401 Bad Request
        console.error('UNAUTHORIZED request:', response.data);
        return response;
      } else if (response.status === HttpStatus.BAD_REQUEST) {
        // Handle 400 Bad Request
        console.error('Bad request:', response.data);
        return response;
      } else if (response.status === HttpStatus.NOT_FOUND) {
        // Handle 404 Not Found
        console.error('Resource not found:', response.data);
        return response;
      } else {
        // Throw an error for other status codes
        console.error(`Request failed with status code ${response.status}: ${response}`);
        throw new Error(`Request failed with status code ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      this.loggerService.logError(JSON.stringify(error), { irbm: url?.includes(process.env.IRBM_BASE_URL) })
      throw error;
    }
  }

  async get<T>(url: string, headers: Record<string, string> = {}, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.request<T>('GET', url, null, headers, config);
  }

  async post<T>(url: string, data: any, headers: Record<string, string> = {}, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.request<T>('POST', url, data, headers, config);
  }

  async put<T>(url: string, data: any, headers: Record<string, string> = {}, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.request<T>('PUT', url, data, headers, config);
  }

  async delete<T>(url: string, headers: Record<string, string> = {}, config?: AxiosRequestConfig): Promise<AxiosResponse> {
    return this.request<T>('DELETE', url, null, headers, config);
  }
}
