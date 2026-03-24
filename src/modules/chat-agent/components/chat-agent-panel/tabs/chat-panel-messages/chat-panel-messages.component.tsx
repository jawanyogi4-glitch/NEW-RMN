import { Button, carterColors, Typography } from 'shyftlabs-dsl';
import { useMemo } from 'react';
import { ArrowDownIcon, Loader2Icon } from 'lucide-react';
import ChatAgentService from '@/services/chat-agent/chat-agent.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import { Skeleton } from '@/lib/material-ui';
import { ChatThreadListType } from '@/modules/chat-agent/helper/chat-agent-helper';
import { useChatThreadsPagination } from '@/modules/chat-agent/hooks/use-chat-threads-pagination.hook';
import DateTimeParser from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';
import ChatPanelHeader from '../../common/chat-panel-header/chat-panel-header.component';
import styles from './chat-panel-messages.module.scss';

type TChatPanelMessages = {
  onMinimize: () => void;
  onThreadSelect: (threadId: string) => void;
  refreshKey?: string | number; // Add refresh trigger prop
  onMenuItemClick?: (item: 'all-chats' | 'carter-ai') => void;
};

// Helper function to format date
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Reset time to compare just dates
  const dateOnly = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const todayOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const yesterdayOnly = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());

  if (dateOnly.getTime() === todayOnly.getTime()) {
    return `Today, ${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
  } else if (dateOnly.getTime() === yesterdayOnly.getTime()) {
    return `Yesterday, ${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}`;
  } else {
    return date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }
};

// Helper function to group threads by date
const groupThreadsByDate = (threads: ChatThreadListType[]) => {
  const grouped: Record<string, ChatThreadListType[]> = {};

  threads.forEach(thread => {
    const dateKey = formatDate(thread.createdAt);
    if (!grouped[dateKey]) {
      grouped[dateKey] = [];
    }
    grouped[dateKey].push(thread);
  });

  return grouped;
};

const ChatPanelMessages: React.FC<TChatPanelMessages> = props => {
  const { onMinimize, onThreadSelect, refreshKey, onMenuItemClick } = props;
  const { experimentalChatAPIConfigs } = useConfigs();

  const chatAgentService = useMemo(
    () => new ChatAgentService(experimentalChatAPIConfigs?.baseUrl as string),
    [experimentalChatAPIConfigs?.baseUrl],
  );

  // Use custom pagination hook for incremental loading
  const { threads, isInitialLoading, isPaginationLoading, hasMore, error, loadMore, retry } = useChatThreadsPagination({
    chatAgentService,
    pageSize: 50, // Load 20 threads at a time
    refreshKey,
  });

  // Group threads by date - now works with accumulated paginated data
  const groupedThreads = useMemo(() => {
    return groupThreadsByDate(threads);
  }, [threads]);

  const renderGroupedThreads = () => {
    const groups = Object.entries(groupedThreads);

    return groups.map(([dateLabel, threads]) => (
      <div key={dateLabel} className={styles.date_group}>
        <div className={styles.date_header} data-current={dateLabel.includes('Today,')}>
          <Typography variant="body-medium" color={carterColors['text-500']}>
            {dateLabel}
          </Typography>
        </div>
        {threads.map(thread => (
          <div key={thread.id} className={styles.list_item} onClick={() => onThreadSelect(thread.id)}>
            <div className={styles.thread_content}>
              <Typography variant="body-medium" color={carterColors['text-900']}>
                {thread.title ?? 'Untitled Conversation'}
              </Typography>
              <Typography variant="body-medium" color={carterColors['text-600']}>
                {DateTimeParser(thread.updatedAt).format(DATE_FORMAT.HH_MM_A)}
              </Typography>
            </div>
          </div>
        ))}
      </div>
    ));
  };

  const renderContent = () => {
    if (isInitialLoading) {
      return (
        <div className={styles.loading_list}>
          {Array(20)
            .fill(' ')
            .map((_, index) => (
              <Skeleton key={index} variant="rectangular" height={72} className={styles.list_item} />
            ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className={styles.no_data_container}>
          <NoDataPlaceholder title="Failed to load messages" description={error} />
          <Button variant="primary" size="medium" onClick={retry} style={{ marginTop: '16px' }}>
            Retry
          </Button>
        </div>
      );
    }

    if (threads && threads.length > 0) {
      return (
        <div className={styles.grouped_list_container}>
          {renderGroupedThreads()}

          {/* Load More Button */}
          {hasMore && (
            <div className={styles.load_more_container}>
              <Button
                variant="secondary"
                size="small"
                onClick={loadMore}
                disabled={isPaginationLoading}
                className={styles.load_more_button}
                icon={isInitialLoading ? <Loader2Icon /> : <ArrowDownIcon />}
                label={isInitialLoading ? 'Loading...' : 'Load More'}
                iconPosition="left"
              />
            </div>
          )}
        </div>
      );
    }

    return (
      <NoDataPlaceholder
        className={styles.no_data_container}
        title="Enter Your query below to initiate a new conversation"
        description=""
      />
    );
  };

  return (
    <div className={styles.container}>
      <ChatPanelHeader title="All Conversations" onMinimize={onMinimize} onMenuItemClick={onMenuItemClick} />
      <div className={styles.body_container}>{renderContent()}</div>
    </div>
  );
};

export default ChatPanelMessages;
