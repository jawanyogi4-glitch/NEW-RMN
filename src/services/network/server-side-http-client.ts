import axios, { AxiosError, AxiosInstance } from 'axios';
import environments from '../../common/environments';
import logger from '../../common/logger';

type Configs = {
  accessToken: string;
  xApiKey?: string;
  baseUrl?: string;
  rawResponse?: boolean;
};

export class ServerSideHttpClient {
  private axios: AxiosInstance;

  constructor(configs: Configs) {
    const { accessToken, xApiKey, baseUrl } = configs;
    const headers = {} as { [key: string]: string };
    if (accessToken) {
      headers.Authorization = `Bearer ${accessToken}`;
    }
    if (xApiKey) {
      headers['x-api-key'] = xApiKey;
    }
    this.axios = axios.create({
      baseURL: baseUrl || environments.API_BASE_URL || environments.APP_BASE_URL,
      headers,
    });

    this.axios.interceptors.request.use(
      config => config,
      (error: AxiosError) => {
        const { headers: _headers, baseURL, params, method, url }: any = error.config;
        logger.error({ baseURL, method, url, params, headers: _headers });
        return Promise.reject(error.request);
      },
    );

    this.axios.interceptors.response.use(
      response => {
        return response;
      },
      (error: AxiosError) => {
        const { headers: _headers, baseURL, params, method, url }: any = error.config;
        logger.error({ baseURL, method, url, params, headers: _headers });
        return Promise.reject(error.response);
      },
    );
  }

  get httpClient() {
    return this.axios;
  }
}
