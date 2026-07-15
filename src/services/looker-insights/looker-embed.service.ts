import type {
  LookerEmbedCookielessSessionData,
  LookerEmbedCookielessTokenData,
} from '@looker/embed-sdk';
import { getAppBaseUrl } from '@/common/helpers';
import { HttpService } from '../network/http.service';

export type AcquireSessionPayload = {
  userId: string;
  accountId: string;
  filters?: Record<string, string>;
};

export type AcquireSessionResponse = LookerEmbedCookielessSessionData & {
  looker_url: string;
};

export type GenerateTokensPayload = {
  userId: string;
  navigation_token?: string | null;
  api_token?: string | null;
};

type Envelope<T> = { status: number; message: string; data: T };

export default class LookerEmbedService extends HttpService {
  constructor() {
    super({ baseUrl: getAppBaseUrl() });
  }

  async acquireSession(
    dashboardId: string | number,
    payload: AcquireSessionPayload,
  ): Promise<AcquireSessionResponse> {
    const response = (await this.post<Envelope<AcquireSessionResponse>>(
      `/api/insight/acquire-session/${encodeURIComponent(String(dashboardId))}`,
      payload,
    )) as Envelope<AcquireSessionResponse>;
    return response.data;
  }

  async generateTokens(
    tokens: LookerEmbedCookielessTokenData,
    userId: string,
  ): Promise<LookerEmbedCookielessSessionData> {
    const response = (await this.post<Envelope<LookerEmbedCookielessSessionData>>(
      '/api/insight/generate-tokens',
      {
        userId,
        navigation_token: tokens.navigation_token,
        api_token: tokens.api_token,
      } satisfies GenerateTokensPayload,
    )) as Envelope<LookerEmbedCookielessSessionData>;
    return response.data;
  }
}
