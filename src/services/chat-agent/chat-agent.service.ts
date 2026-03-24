import { getCookie } from 'cookies-next';
import logger from '@/common/logger';
import { ChatMessageType, ChatThreadsResponse } from '@/modules/chat-agent/helper/chat-agent-helper';
import { AttachmentFile } from '@/modules/chat-agent/helper/chat-attachment.helper';
import { getAppBaseUrl } from '@/common/helpers';
import { ACCESS_TOKEN_COOKIE, ACCOUNT_ID_COOKIE, NAVIOS_TOKEN_COOKIE } from '@/common/constants';
import { HttpService } from '../network/http.service';
import { CHAT_THREAD_BY_ID_QUERY, CHAT_THREADS_QUERY } from './graphql/chat-agent.graphql';

type TInvokeAgentVar = {
  message: string;
  threadId?: string;
  timezone?: string;
  additionalContext?: string;
  userId?: string;
};

type TChatThreadsQueryVariables = {
  pagination: Record<'pageNo' | 'pageSize', number>;
  sort?: { field: string; order: 'ASC' | 'DESC' };
  filters?: any;
};

export default class ChatAgentService {
  private httpService!: HttpService;
  private readonly baseUrl: string;
  private readonly rmnToken: string;
  private isRefreshingToken: boolean = false;
  private refreshTokenPromise: Promise<boolean> | null = null;
  private isInitialized: boolean = false;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl;
    this.rmnToken = getCookie(ACCESS_TOKEN_COOKIE) as string;
    this.updateHttpService();
  }

  private async ensureTokenAvailable(): Promise<boolean> {
    const token = this.getTokenFromCookie();

    if (token) {
      return true;
    }

    if (!this.isInitialized) {
      logger.info('No NaviOS token found, initializing...');
      const success = await this.refreshAccessToken();
      this.isInitialized = true;
      return success;
    }

    return false;
  }

  private getTokenFromCookie(): string | null {
    const token = getCookie(NAVIOS_TOKEN_COOKIE);
    return token ? String(token) : null;
  }

  private updateHttpService(): void {
    const token = this.getTokenFromCookie();
    this.httpService = new HttpService({ baseUrl: this.baseUrl, accessToken: token || '' });
  }

  private async refreshAccessToken(): Promise<boolean> {
    if (this.isRefreshingToken && this.refreshTokenPromise) {
      return this.refreshTokenPromise;
    }

    this.isRefreshingToken = true;
    this.refreshTokenPromise = (async () => {
      try {
        logger.info('Refreshing NaviOS token from cookie...');

        const response = await fetch(`${getAppBaseUrl() || ''}/api/auth/navios-refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
        });

        if (!response.ok) {
          throw new Error(`Token refresh failed with status ${response.status}`);
        }

        const data = await response.json();

        if (!data.success) {
          throw new Error('Token refresh response invalid');
        }

        this.updateHttpService();

        logger.info('Successfully refreshed NaviOS access token from cookie');
        return true;
      } catch (error) {
        logger.error('Failed to refresh access token', error);
        return false;
      } finally {
        this.isRefreshingToken = false;
        this.refreshTokenPromise = null;
      }
    })();

    return this.refreshTokenPromise;
  }

  private is401Error(error: any): boolean {
    return (
      error?.response?.status === 401 || error?.status === 401 || (error?.message && error.message.includes('HTTP 401'))
    );
  }

  /**
   * Generic retry wrapper that handles 401 errors and token refresh
   * @param operation - Function that performs the API operation
   * @param operationName - Name of operation for logging
   * @returns Result of the operation
   */
  /**
   * Generic wrapper that ensures token is available and handles 401 errors
   */
  private async executeWithToken<T>(operation: () => Promise<T>, operationName: string): Promise<T> {
    const tokenAvailable = await this.ensureTokenAvailable();
    if (!tokenAvailable) {
      throw new Error('Failed to obtain NaviOS access token');
    }

    try {
      return await operation();
    } catch (error) {
      if (this.is401Error(error)) {
        logger.info(`Received 401 error in ${operationName}, attempting to refresh token...`);

        const refreshSuccess = await this.refreshAccessToken();

        if (refreshSuccess) {
          logger.info(`Token refreshed successfully, retrying ${operationName}...`);
          return await operation();
        } else {
          logger.error(`Failed to refresh token for ${operationName}`);
          throw new Error('Token refresh failed');
        }
      }
      throw error;
    }
  }

  getMetadata({
    additionalContext,
    userId,
    timezone,
  }: Partial<{ additionalContext: string; userId: string; timezone?: string }>) {
    const accountId = getCookie(ACCOUNT_ID_COOKIE);
    return {
      'rmn-token': this.rmnToken,
      accountId,
      ...(additionalContext && { additionalContext }),
      ...(timezone && { timezone }),
      ...(userId && { 'user-id': userId }),
    };
  }

  appendRMNTokenWithBody(variables: TInvokeAgentVar) {
    const accountId = getCookie(ACCOUNT_ID_COOKIE);
    const { additionalContext, userId, ...restVariables } = variables;
    return {
      ...restVariables,
      ...((this.rmnToken || accountId || additionalContext || userId) && {
        metadata: {
          'rmn-token': this.rmnToken,
          accountId,
          ...(additionalContext && { additionalContext }),
          ...(userId && { 'user-id': userId }),
        },
      }),
    };
  }

  async invokeAgentStream(
    agentId: string,
    variables: TInvokeAgentVar,
    signal?: AbortSignal,
    attachments?: AttachmentFile[],
  ): Promise<Response> {
    const performRequest = async (): Promise<Response> => {
      const token = this.getTokenFromCookie();

      const formData = new FormData();
      formData.append('message', variables.message);

      if (variables.threadId) {
        formData.append('threadId', variables.threadId);
      }

      formData.append('providerApiKey', '');

      const metadata = this.getMetadata({
        additionalContext: variables.additionalContext,
        userId: variables.userId,
        timezone: variables.timezone,
      });
      formData.append('metadata', JSON.stringify(metadata));

      if (attachments && attachments.length > 0) {
        attachments.forEach(attachment => {
          formData.append('files', attachment.file, attachment.name);
        });
      }

      const response = await fetch(`${this.baseUrl}/agents/${agentId}/invoke`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
          'X-Tenant-Token': this.rmnToken,
        },
        body: formData,
        signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    };

    try {
      return await this.executeWithToken(performRequest, 'invokeAgentStream');
    } catch (error) {
      logger.error('Unable to connect to streaming endpoint', error);
      throw error;
    }
  }

  async reconnectStream({ agentId, messageId, signal }: { agentId: string; messageId: string; signal?: AbortSignal }) {
    const performRequest = async (): Promise<Response> => {
      const token = this.getTokenFromCookie();

      const response = await fetch(`${this.baseUrl}/agents/${agentId}/invoke/stream/${messageId}`, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
          'X-Tenant-Token': this.rmnToken,
        },
        signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    };

    try {
      return await this.executeWithToken(performRequest, 'reconnectStream');
    } catch (error) {
      logger.error('Unable to connect to streaming endpoint', error);
      throw error;
    }
  }

  async getThreads(variables?: TChatThreadsQueryVariables): Promise<ChatThreadsResponse> {
    try {
      const response = await this.executeWithToken(
        () =>
          this.httpService.get('/graphql', {
            params: {
              query: CHAT_THREADS_QUERY,
              variables: JSON.stringify(variables),
            },
            headers: {
              'X-Tenant-Token': this.rmnToken,
            },
          }),
        'getThreads',
      );
      return {
        data: response.data?.chatThreads?.data ?? [],
        pagination: response.data?.chatThreads?.pagination ?? {
          pageNo: 1,
          pageSize: 0,
          totalRecords: 0,
        },
      };
    } catch (error) {
      logger.error('Error fetching threads', error);
      return {
        data: [],
        pagination: {
          pageNo: 1,
          pageSize: 0,
          totalRecords: 0,
        },
      };
    }
  }

  async getThreadById(
    threadId: string,
    pagination?: { pageNo: number; pageSize: number },
  ): Promise<
    | {
        title: string;
        createdAt: string;
        updatedAt: string;
        messages: Array<ChatMessageType>;
      }
    | undefined
  > {
    try {
      const response = await this.executeWithToken(
        () =>
          this.httpService.get('/graphql', {
            params: {
              query: CHAT_THREAD_BY_ID_QUERY,
              variables: JSON.stringify({
                id: threadId,
                pagination: pagination || {
                  pageNo: 1,
                  pageSize: 5,
                },
              }),
            },
            headers: {
              'X-Tenant-Token': this.rmnToken,
            },
          }),
        'getThreadById',
      );
      return response?.data?.chatThread;
    } catch (error) {
      logger.error('Error fetching thread details', error);
      return undefined;
    }
  }
}
