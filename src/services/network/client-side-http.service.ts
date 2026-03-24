import axios, { AxiosError, AxiosInstance } from 'axios';
import { getCookie } from 'cookies-next';
import { ACCESS_TOKEN_COOKIE } from '@/common/constants';
import ROUTES from '@/common/routes';
import { windowRedirection } from '@/common/helpers';
import environments from '../../common/environments';
import logger from '../../common/logger';
import { showLoader, showMessage } from '../../redux/actions';

type Configs = {
  ssrServer?: boolean;
  baseUrl?: string;
  rawResponse?: boolean;
};

export class ClientSideHttpClient {
  private axios: AxiosInstance;

  constructor(configs: Configs = { ssrServer: false }) {
    const { ssrServer, baseUrl } = configs;
    this.axios = axios.create({
      baseURL: !ssrServer ? baseUrl || environments.API_BASE_URL : environments.APP_BASE_URL || '/',
    });

    this.axios.interceptors.request.use(
      config => {
        if (!config.silent) {
          showLoader(true);
        }
        const token = getCookie(ACCESS_TOKEN_COOKIE);
        if (token) {
          config.headers = {
            ...config.headers,
            Authorization: `Bearer ${token}`,
          } as any;
        }
        return config;
      },
      (error: AxiosError) => {
        showLoader(false);
        logger.error(error);
        return Promise.reject(error.request);
      },
    );

    this.axios.interceptors.response.use(
      response => {
        showLoader(false);
        return response;
      },
      (error: AxiosError) => {
        showLoader(false);
        if (error?.status === 404) {
          windowRedirection(ROUTES.NOT_FOUND);
          return undefined;
        }
        if (error.status === 401) {
          showMessage('Session Expired, please login again to continue.');
          windowRedirection(ROUTES.AUTH.LOGOUT);
          return undefined;
        }
        return Promise.reject(error.response);
      },
    );
  }

  get httpClient() {
    return this.axios;
  }
}
