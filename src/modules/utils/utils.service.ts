import {
  BadRequestException,
  Injectable,
  NotAcceptableException,
  NotFoundException,
} from "@nestjs/common";
import axios from "axios";
import { HelperConfigService } from "src/shared/services/helper-config.service";
@Injectable()
export class UtilsService {
  constructor(
    private readonly helperConfigService: HelperConfigService, // private readonly helperConfigService,
  ) {
    //......
  }
  // import { server } from "@config";
  // import { getCookie } from "@utils";
  loginPath = "/user/login";

  codeMessage: any = {
    200: "The server successfully returned the requested data. ",
    201: " New or modified data is successful. ",
    202: " A request has entered the background queue (asynchronous task). ",
    204: " Delete data successfully. ",
    400: " The request was sent with an error, and the server did not perform operations to create or modify data. ",
    401: "The user does not have permission (invalid token or username, password is incorrect). ",
    403: " User is authorized, but access is forbidden. ",
    404: " The request was made for a record that does not exist and the server did not operate. ",
    406: " The format of the request is not available. ",
    410: "The requested resource was permanently deleted and will not be obtained again. ",
    422: " A validation error occurred while creating an object. ",
    500: "The server has an error, please check the server. ",
    502: " Gateway error. ",
    503: "The service is unavailable, the server is temporarily overloaded or maintained. ",
    504: "The gateway timed out. ",
    ECONNREFUSED: "Error: connect ECONNREFUSED",
  };

  loginRequest = (url?: any, params?: any) => {
    const axiosConfig = {
      method: (params && params.method) || "GET",
      url,
      baseURL: this.helperConfigService.irbmServer(),
      data: (params && params.data) || "",
      params: (params && params.params) || "",
      headers: params.headers,
    };
    return axios(axiosConfig)
      .then((res) => {
        return res?.data ? res.data : res;
      })
      .catch((error) => {
        if (error.response?.data) {
          return error?.response?.data;
        } else {
          return {
            errCode: "EE900",
            errMsg: "Unknown Error",
          };
        }
      });
  };

  request1 = (
    link?: string,
    params?: any,
    isAuthorized = null,
    noPrefix = null,
    header?: any,
  ) => {
    let headers: any = {
      "Content-Type": params?.headers?.ContentType
        ? params?.headers?.ContentType
        : "application/json; charset=utf-8",
    };
    header && (headers = { ...headers, ...header });

    let token = null;
    let tokenValidTime = null;
    // let token = getCookie('token', document.cookie);;
    // if (localStorage?.getItem("accessToken")) {
    //   token = localStorage.getItem("accessToken");
    token =
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpZCI6MSwicm9sZXMiOlsiU3VwZXJ1c2VyIl0sInJvbGVJZHMiOlsxXSwiaWF0IjoxNjk4MDU5NTQ1LCJleHAiOjE2OTgxNDQxNDV9.9RkEthw6ATQi_s-A0tsNym_0SVKqEB5_24VU3z_SWz0";
    //   tokenValidTime = localStorage.getItem("accessTokenValidTime");
    // }

    token &&
      (headers = { ...headers, ...{ Authorization: `Bearer ${token}` } });

    const axiosConfig = {
      method: (params && params?.method) || "GET",
      url: link,
      baseURL: this.helperConfigService.irbmServer(),
      data: (params && params.data) || "",
      params: (params && params.params) || "",
      headers: headers,
    };

    return (
      axios(axiosConfig)
        .then((res) => {
          // console.log(res)
          return res?.data;
        })
        // .catch((error) => {
        //   if (error.response?.data) {
        //     // return error?.response?.data;
        //     if (
        //       error.response.data.statusCode == "400" &&
        //       error.response.code == "ERR_BAD_REQUEST"
        //     )
        //       history.push("/user/login");

        //     if (
        //       error.response.data.statusCode == "401" &&
        //       error.response.code == "ERR_BAD_REQUEST"
        //     )
        //       history.push("/user/login");

        //     if (error.response.data.statusCode == "401")
        //       history.push("/user/login");
        //     else if (error.response.data.statusCode == "403") history.push("/403");
        //     else if (error.response.data.statusCode == "500") history.push("/500");
        //     else if (error.response.data.statusCode == "404") history.push("/404");
        //     //throw new Error(codeMessage[error?.response?.data?.statusCode]);
        //     return error?.response?.data; /*Thrown error by mahadee */
        //   } else if (error.request) {
        //     if (error.code == "ERR_NETWORK") {
        //       //api server not connected
        //       history.push("/500");
        //     }
        //     if (!error.hasOwnProperty("errno") || !error.hasOwnProperty("code")) {
        //       return {
        //         errCode: "Unknown",
        //         errMsg: codeMessage["ECONNREFUSED"],
        //       };
        //     }
        //     return {
        //       errCode: error.code,
        //       //@ts-ignore
        //       errMsg: codeMessage[error?.response?.data?.statusCode],
        //     };
        //   } else {
        //     if (typeof document !== "undefined") {
        //       return {
        //         errCode: "EE900",
        //         errMsg: "Unknown Error",
        //       };
        //     }
        //   }
        //   return false;
        // });

        .catch((err) => {
          // console.log(err);
          // todo : have to handle exception in proper way
          // calling form supplier and response from sqeims
          throw new BadRequestException(err.response.data);
        })
    );
  };

  // axios.interceptors.request.use(
  //   function (config) {
  //     // Do something before request is sent
  //     return config;
  //   },
  //   function (error) {
  //     // Do something with request error
  //     return Promise.reject(error);
  //   }
  // );

  // // Add a response interceptor
  // axios.interceptors.response.use(
  //   function (response) {
  //     // Do something with response data
  //     return response;
  //   },
  //   function (error) {
  //     // Do something with response error
  //     return Promise.reject(error);
  //   }
  // );
}
