import { useState, useCallback, useEffect, useRef } from 'react';
import ChatAgentService from '@/services/chat-agent/chat-agent.service';
import { ChatThreadListType } from '@/modules/chat-agent/helper/chat-agent-helper';
import logger from '@/common/logger';
import useAccount from '@/contexts/account/account-data.hook';

type UseChatThreadsPaginationProps = {
  chatAgentService: ChatAgentService;
  pageSize?: number;
  refreshKey?: string | number;
};

type PaginationState = {
  threads: ChatThreadListType[];
  isInitialLoading: boolean;
  isPaginationLoading: boolean;
  hasMore: boolean;
  currentPage: number;
  totalRecords: number;
  error: string | null;
};

export const useChatThreadsPagination = ({
  chatAgentService,
  pageSize = 20,
  refreshKey,
}: UseChatThreadsPaginationProps) => {
  const { account } = useAccount();
  const [state, setState] = useState<PaginationState>({
    threads: [],
    isInitialLoading: true,
    isPaginationLoading: false,
    hasMore: true,
    currentPage: 0,
    totalRecords: 0,
    error: null,
  });

  const isFetchingRef = useRef(false);

  const mergeThreads = useCallback((existingThreads: ChatThreadListType[], newThreads: ChatThreadListType[]) => {
    const threadMap = new Map<string, ChatThreadListType>();

    existingThreads.forEach(thread => {
      threadMap.set(thread.id, thread);
    });

    newThreads.forEach(thread => {
      threadMap.set(thread.id, thread);
    });

    return Array.from(threadMap.values()).sort((a, b) => {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, []);

  const loadPage = useCallback(
    async (pageNo: number, isInitial = false) => {
      if (isFetchingRef.current) {
        logger.info('Fetch already in progress, skipping...');
        return;
      }

      isFetchingRef.current = true;

      try {
        setState(prev => ({
          ...prev,
          ...(isInitial ? { isInitialLoading: true } : { isPaginationLoading: true }),
          error: null,
        }));

        const response = await chatAgentService.getThreads({
          pagination: {
            pageNo,
            pageSize,
          },
          sort: {
            field: 'updatedAt',
            order: 'DESC',
          },
          filters: { json: { eq: { field: 'metadata.accountId', value: account?.id } } },
        });

        setState(prev => {
          const mergedThreads = isInitial ? response.data : mergeThreads(prev.threads, response.data);

          const totalLoaded = mergedThreads.length;
          const hasMore = totalLoaded < response.pagination.totalRecords;

          return {
            threads: mergedThreads,
            isInitialLoading: false,
            isPaginationLoading: false,
            hasMore,
            currentPage: pageNo,
            totalRecords: response.pagination.totalRecords,
            error: null,
          };
        });
      } catch (error) {
        logger.error('Error loading threads page', error);
        setState(prev => ({
          ...prev,
          isInitialLoading: false,
          isPaginationLoading: false,
          error: 'Failed to load messages. Please try again.',
        }));
      } finally {
        isFetchingRef.current = false;
      }
    },
    [chatAgentService, pageSize, mergeThreads],
  );

  const loadMore = useCallback(() => {
    if (!state.hasMore || state.isPaginationLoading || isFetchingRef.current) {
      return;
    }

    const nextPage = state.currentPage + 1;
    loadPage(nextPage, false);
  }, [state.hasMore, state.isPaginationLoading, state.currentPage, loadPage]);

  const refresh = useCallback(() => {
    setState(prev => ({
      ...prev,
      threads: [],
      currentPage: 0,
      hasMore: true,
    }));
    loadPage(1, true);
  }, [loadPage]);

  const retry = useCallback(() => {
    if (state.currentPage === 0) {
      loadPage(1, true);
    } else {
      loadMore();
    }
  }, [state.currentPage, loadPage, loadMore]);

  useEffect(() => {
    refresh();
  }, [refreshKey]);

  return {
    threads: state.threads,
    isInitialLoading: state.isInitialLoading,
    isPaginationLoading: state.isPaginationLoading,
    hasMore: state.hasMore,
    error: state.error,
    totalRecords: state.totalRecords,
    loadMore,
    refresh,
    retry,
  };
};
