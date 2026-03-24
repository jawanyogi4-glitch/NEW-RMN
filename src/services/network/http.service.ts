import { AxiosInstance, AxiosRequestConfig } from 'axios';
import { validateAndSanitizeUrl } from '@/common/helpers';
import logger from '@/common/logger';
import { ClientSideHttpClient } from './client-side-http.service';
import { ServerSideHttpClient } from './server-side-http-client';

export type HttpServiceConfig = {
  accessToken?: string;
  xApiKey?: string;
  ssrServer?: boolean;
  baseUrl?: string;
  rawResponse?: boolean;
};

export class HttpService {
  protected httpClient: AxiosInstance;
  private config: HttpServiceConfig;

  constructor(config: HttpServiceConfig = { ssrServer: false, rawResponse: false }) {
    this.config = config;
    const { accessToken = '', ssrServer, xApiKey = '', baseUrl = '', rawResponse = false } = this.config;
    if (accessToken || xApiKey) {
      this.httpClient = new ServerSideHttpClient({ accessToken, xApiKey, baseUrl, rawResponse }).httpClient;
    } else {
      this.httpClient = new ClientSideHttpClient({ ssrServer, baseUrl, rawResponse }).httpClient;
    }
  }

  private validateUrl(url: string): string {
    try {
      const validatedUrl = validateAndSanitizeUrl(url, true);

      // Resolve relative URLs against a safe base to allow validation
      const baseForResolution =
        this.config?.baseUrl || (typeof window !== 'undefined' ? window.location.origin : undefined);

      const urlObj = baseForResolution ? new URL(validatedUrl, baseForResolution) : new URL(validatedUrl);

      // Block dangerous protocols
      const dangerousProtocols = ['file:', 'ftp:', 'gopher:', 'dict:', 'ldap:', 'ldaps:', 'telnet:', 'tftp:'];
      if (dangerousProtocols.includes(urlObj.protocol)) {
        throw new Error(`Dangerous protocol not allowed: ${urlObj.protocol}`);
      }

      // Block local/private IP addresses (SSRF protection)
      let localHostnames: string[] = [];
      if (process.env.NODE_ENV !== 'development') {
        localHostnames = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
      }
      const privateIPRanges = [
        /^10\./, // 10.0.0.0/8
        /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // 172.16.0.0/12
        /^192\.168\./, // 192.168.0.0/16
        /^169\.254\./, // Link-local
        /^fc00:/, // Unique local IPv6
        /^fe80:/, // Link-local IPv6
      ];

      if (localHostnames.includes(urlObj.hostname) || privateIPRanges.some(range => range.test(urlObj.hostname))) {
        throw new Error(`Local/private IP addresses not allowed: ${urlObj.hostname}`);
      }

      return validatedUrl;
    } catch (error) {
      logger.error(error);
      throw new Error(`Invalid URL: ${url}`);
    }
  }

  request<T = any>(config: AxiosRequestConfig): Promise<T> {
    if (config.url) {
      config.url = this.validateUrl(config.url);
    }
    return this.httpClient.request(config).then(response => (this.config.rawResponse ? response : response.data));
  }

  get<T = any>(url: string, config: AxiosRequestConfig = {}) {
    const validatedUrl = this.validateUrl(url);
    return this.httpClient
      .get<T>(validatedUrl, config)
      .then(response => (this.config.rawResponse ? response : response.data));
  }

  post<T = any>(url: string, data = {}, config: AxiosRequestConfig = {}) {
    const validatedUrl = this.validateUrl(url);
    return this.httpClient
      .post<T>(validatedUrl, data, config)
      .then(response => (this.config.rawResponse ? response : response.data));
  }

  put(url: string, data = {}, config: AxiosRequestConfig = {}): Promise<any> {
    const validatedUrl = this.validateUrl(url);
    return this.httpClient
      .put(validatedUrl, data, config)
      .then(response => (this.config.rawResponse ? response : response.data));
  }

  patch<T = any>(url: string, data = {}, config: AxiosRequestConfig = {}) {
    const validatedUrl = this.validateUrl(url);
    return this.httpClient
      .patch<T>(validatedUrl, data, config)
      .then(response => (this.config.rawResponse ? response : response.data));
  }

  delete(url: string, data = {}, config: AxiosRequestConfig = {}): Promise<any> {
    const validatedUrl = this.validateUrl(url);
    return this.httpClient
      .delete(validatedUrl, { data, ...config })
      .then(response => (this.config.rawResponse ? response : response.data));
  }
}
