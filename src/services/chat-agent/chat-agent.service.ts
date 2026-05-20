import { getCookie } from 'cookies-next';
import logger from '@/common/logger';
import { getAppBaseUrl } from '@/common/helpers';
import ROUTES from '@/common/routes';
import { ChatMessageType, ChatThreadsResponse } from '@/modules/chat-agent/helper/chat-agent-helper';
import { AttachmentFile } from '@/modules/chat-agent/helper/chat-attachment.helper';
import { ACCOUNT_ID_COOKIE } from '@/common/constants';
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

const chatAgentApi = (path: string) => `${getAppBaseUrl()}${path}`;

export default class ChatAgentService {
  getMetadata({
    additionalContext,
    userId,
    timezone,
  }: Partial<{ additionalContext: string; userId: string; timezone?: string }>) {
    const accountId = getCookie(ACCOUNT_ID_COOKIE);
    return {
      accountId,
      ...(additionalContext && { additionalContext }),
      ...(timezone && { timezone }),
      ...(userId && { 'user-id': userId }),
    };
  }

  async invokeAgentStream(
    variables: TInvokeAgentVar,
    signal?: AbortSignal,
    attachments?: AttachmentFile[],
  ): Promise<Response> {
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

    try {
      const response = await fetch(chatAgentApi(ROUTES.API.CHAT_AGENT_SSE), {
        method: 'POST',
        body: formData,
        signal,
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    } catch (error) {
      logger.error('Unable to connect to streaming endpoint', error);
      throw error;
    }
  }

  async reconnectStream({ messageId, signal }: { messageId: string; signal?: AbortSignal }) {
    try {
      const response = await fetch(
        `${chatAgentApi(ROUTES.API.CHAT_AGENT_SSE)}?messageId=${encodeURIComponent(messageId)}`,
        {
          method: 'GET',
          signal,
          credentials: 'include',
        },
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return response;
    } catch (error) {
      logger.error('Unable to reconnect streaming endpoint', error);
      throw error;
    }
  }

  async getThreads(variables?: TChatThreadsQueryVariables): Promise<ChatThreadsResponse> {
    try {
      const response = await fetch(chatAgentApi(ROUTES.API.CHAT_AGENT_GRAPHQL), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          query: CHAT_THREADS_QUERY,
          variables,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();

      return {
        data: result.data?.data?.chatThreads?.data ?? [],
        pagination: result.data?.data?.chatThreads?.pagination ?? {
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
      const response = await fetch(chatAgentApi(ROUTES.API.CHAT_AGENT_GRAPHQL), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        credentials: 'include',
        body: JSON.stringify({
          query: CHAT_THREAD_BY_ID_QUERY,
          variables: {
            id: threadId,
            pagination: pagination || {
              pageNo: 1,
              pageSize: 5,
            },
          },
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const result = await response.json();
      return result.data?.data?.chatThread;
    } catch (error) {
      logger.error('Error fetching thread details', error);
      return undefined;
    }
  }
}
