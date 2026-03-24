import { carterColors, Typography, Button } from 'shyftlabs-dsl';
import useSWR from 'swr';
import { useMemo, useRef, useEffect, useState, useCallback } from 'react';
import ChatAgentService from '@/services/chat-agent/chat-agent.service';
import useConfigs from '@/contexts/app-configs/app-configs.hooks';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import { ChevronLeftIcon } from '@/lib/icons';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import { ChatAgentRole } from '@/modules/chat-agent/helper/chat-agent-helper';
import ChatPanelHeader from '../../common/chat-panel-header/chat-panel-header.component';
import StreamingMessageComponent from '../../../streaming-message/streaming-message.component';
import SystemMessageLoader from '../../../system-message-loader/system-message-loader.component';
import { StreamingMessage } from '../../../../helper/chat-streaming.helper';
import { ChatAgentErrorType, ChatMessageType } from '../../../../helper/chat-agent-helper';
import { groupMessages, isFileGroup } from '../../../../helper/chat-message-grouping.helper';
import FileAttachment from '../../../streaming-message/file-attachment.component';
import styles from './chat-panel-details.module.scss';

type TChatPanelDetails = {
  threadId: string;
  onBack: () => void;
  onMinimize: () => void;
  messages?: StreamingMessage[];
  threadTitle?: string;
  streamingError?: string | null;
  agentError?: ChatAgentErrorType;
  networkError?: boolean;
  onRetry?: () => Promise<void>;
  onThreadDataLoaded?: (messages: any[]) => void;
  isStreaming?: boolean;
  isProcessing?: boolean;
  onMenuItemClick?: (item: 'all-chats' | 'carter-ai') => void;
};

const ChatPanelDetails: React.FC<TChatPanelDetails> = props => {
  const {
    threadId,
    onMinimize,
    messages: propMessages,
    threadTitle: propThreadTitle,
    streamingError,
    agentError,
    networkError,
    onRetry,
    onThreadDataLoaded,
    isStreaming,
    isProcessing,
    onMenuItemClick,
    onBack,
  } = props;
  const { experimentalChatAPIConfigs } = useConfigs();
  const { isVisible } = useChatAgent();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  const [currentPage, setCurrentPage] = useState(1);
  const [allMessages, setAllMessages] = useState<ChatMessageType[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMoreMessages, setHasMoreMessages] = useState(false);
  const [streamedMessages, setStreamedMessages] = useState<ChatMessageType[]>([]);
  const [lastStreamCompleted, setLastStreamCompleted] = useState(false);
  const [threadTitle, setThreadTitle] = useState<string>('');
  const [revalidateTimestamp, setRevalidateTimestamp] = useState<number>(Date.now());
  const [shouldRevalidateOnVisibility, setShouldRevalidateOnVisibility] = useState(false);
  const pageSize = 5;
  const prevIsStreamingRef = useRef<boolean>(false);
  const prevIsVisibleRef = useRef<boolean>(isVisible);

  const chatAgentService = useMemo(
    () => new ChatAgentService(experimentalChatAPIConfigs?.baseUrl as string),
    [experimentalChatAPIConfigs?.baseUrl],
  );

  useEffect(() => {
    if (isVisible && !prevIsVisibleRef.current) {
      setRevalidateTimestamp(Date.now());
      setShouldRevalidateOnVisibility(true);
    }
    prevIsVisibleRef.current = isVisible;
  }, [isVisible]);

  useEffect(() => {
    if (prevIsStreamingRef.current && !isStreaming) {
      setLastStreamCompleted(true);
      if (propMessages && propMessages.length > 0) {
        setStreamedMessages(propMessages as ChatMessageType[]);
      }
      setTimeout(() => setLastStreamCompleted(false), 1000);
    }
    prevIsStreamingRef.current = isStreaming || false;
  }, [isStreaming, propMessages]);

  // Fetch thread data when:
  // 1. Not currently streaming
  // 2. We have a valid threadId
  // 3. Either initial load (no propMessages) OR loading additional pages (currentPage > 1) OR panel just became visible
  // 4. NOT immediately after streaming completed
  // The revalidateTimestamp in the key ensures fresh data is fetched when panel reopens
  const shouldFetchThreadData =
    !isStreaming &&
    !lastStreamCompleted &&
    threadId &&
    (!propMessages || propMessages.length === 0 || currentPage > 1 || shouldRevalidateOnVisibility);

  const { data: threadData, isLoading } = useSWR(
    shouldFetchThreadData ? { key: 'chat-thread-details', threadId, currentPage, revalidateTimestamp } : null,
    () => chatAgentService.getThreadById(threadId, { pageNo: currentPage, pageSize }),
  );

  useEffect(() => {
    if (threadData) {
      setShouldRevalidateOnVisibility(false);

      if (threadData.title) {
        setThreadTitle(threadData.title);
      }

      if (threadData.messages && threadData.messages.length > 0) {
        let sorted: ChatMessageType[];
        if (currentPage === 1) {
          sorted = [...threadData.messages].sort(
            (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
          );
          setAllMessages(sorted);

          if (onThreadDataLoaded && !isStreaming) {
            onThreadDataLoaded(sorted);
          }
        } else {
          setAllMessages(prevMessages => {
            const merged = [...prevMessages, ...threadData.messages, ...streamedMessages];
            const uniqueMessages = Array.from(new Map(merged.map(msg => [msg.id, msg])).values());
            return [...uniqueMessages].sort(
              (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
            );
          });
        }
        if (threadData.messages.length < pageSize) {
          setHasMoreMessages(false);
        } else {
          setHasMoreMessages(true);
        }
      } else if (threadData.messages?.length === 0) {
        setHasMoreMessages(false);
      }
    }
  }, [threadData, currentPage, pageSize, onThreadDataLoaded, isStreaming]);

  const handleLoadMore = useCallback(async () => {
    if (isLoadingMore || !hasMoreMessages) return;

    setIsLoadingMore(true);
    const prevScrollHeight = messagesContainerRef.current?.scrollHeight || 0;

    try {
      setCurrentPage(prev => prev + 1);
      await new Promise(resolve => setTimeout(resolve, 100));
      if (messagesContainerRef.current) {
        const newScrollHeight = messagesContainerRef.current.scrollHeight;
        messagesContainerRef.current.scrollTop = newScrollHeight - prevScrollHeight;
      }
    } finally {
      setIsLoadingMore(false);
    }
  }, [isLoadingMore, hasMoreMessages]);

  useEffect(() => {
    if (messagesEndRef.current && currentPage === 1) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [propMessages, currentPage]);

  useEffect(() => {
    if (streamingError && messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [streamingError]);

  const messages = useMemo(() => {
    if ((isStreaming || isProcessing) && propMessages && propMessages.length > 0) {
      return [...(propMessages as ChatMessageType[])].sort(
        (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      );
    }
    const merged = [...allMessages, ...streamedMessages];
    const uniqueMessages = Array.from(new Map(merged.map(msg => [msg.id, msg])).values());
    return uniqueMessages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  }, [propMessages, allMessages, streamedMessages, isStreaming, isProcessing]);

  const displayTitle = propThreadTitle || threadTitle || 'Chat Thread';
  const showError = streamingError;
  const showAgentError = agentError;
  const showNetworkError = networkError;

  const [isRetrying, setIsRetrying] = useState(false);

  const handleRetry = async () => {
    if (!onRetry) return;

    setIsRetrying(true);
    try {
      await onRetry();
    } catch (error) {
      console.error('Retry failed:', error);
    } finally {
      setIsRetrying(false);
    }
  };

  const shouldShowLoading =
    isLoading && !isStreaming && (!propMessages || propMessages.length === 0) && currentPage === 1;

  if (shouldShowLoading) {
    return (
      <div className={styles.container}>
        <ChatPanelHeader title="Ask Carter" onMinimize={onMinimize} onMenuItemClick={onMenuItemClick} />
        <div className={styles.loading_container}>
          <LoadingDots variant="inline" text="Loading..." />
        </div>
      </div>
    );
  }

  if (!threadData && !propMessages?.length && !isLoading && !isStreaming) {
    return (
      <div className={styles.container}>
        <ChatPanelHeader title="Ask Carter" onMinimize={onMinimize} onMenuItemClick={onMenuItemClick} />
        <div className={styles.error_container}>
          <Typography variant="body-medium" color={carterColors['text-500']}>
            Failed to load thread details
          </Typography>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <ChatPanelHeader
        title={displayTitle}
        leftAction={<ChevronLeftIcon onClick={onBack} />}
        onMinimize={onMinimize}
        onMenuItemClick={onMenuItemClick}
      />
      <div className={styles.body_container}>
        {showError && (
          <div className={styles.error_banner}>
            <Typography variant="body-regular" color={carterColors['text-500']}>
              {showError}
            </Typography>
          </div>
        )}

        <div className={styles.messages_container} ref={messagesContainerRef}>
          {!isStreaming &&
            !isProcessing &&
            hasMoreMessages &&
            (allMessages.length > 0 || streamedMessages.length > 0) &&
            currentPage >= 1 && (
              <div className={styles.load_more_container}>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={handleLoadMore}
                  disabled={isLoadingMore}
                  label={isLoadingMore ? 'Loading...' : 'Load more'}
                />
              </div>
            )}
          {messages && messages.length > 0 ? (
            groupMessages(messages as StreamingMessage[]).map((group, index, groups) => {
              if (isFileGroup(group)) {
                const role = group[0]?.role || ChatAgentRole.USER;
                return (
                  <div
                    key={`file-group-${index}`}
                    className={`${styles.file_messages_row} ${
                      role === ChatAgentRole.USER ? styles.user_files : styles.assistant_files
                    }`}
                  >
                    {group.map(fileMsg => (
                      <FileAttachment
                        key={fileMsg.id}
                        messageContent={fileMsg.content}
                        role={fileMsg.role as ChatAgentRole}
                      />
                    ))}
                  </div>
                );
              }
              return <StreamingMessageComponent key={group.id} message={group} isLast={index === groups.length - 1} />;
            })
          ) : (
            <div className={styles.no_messages_container}>
              <Typography variant="body-medium" color={carterColors['text-500']}>
                No messages in this thread yet.
              </Typography>
            </div>
          )}

          {showAgentError && (
            <div className={styles.error_banner}>
              <div className={styles.agent_error_message}>
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  <strong>Agent Error:</strong> {showAgentError.error.message}
                </Typography>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={handleRetry}
                  disabled={isRetrying || isStreaming || isProcessing}
                  style={{ alignSelf: 'flex-start' }}
                  label={isRetrying ? 'Retrying...' : 'Retry'}
                />
              </div>
            </div>
          )}

          {showNetworkError && (
            <div className={styles.error_banner}>
              <div className={styles.agent_error_message}>
                <Typography variant="body-regular" color={carterColors['text-500']}>
                  <strong>Network Error:</strong> Your connection might be interrupted. Please try again.
                </Typography>
                <Button
                  variant="secondary"
                  size="small"
                  onClick={handleRetry}
                  disabled={isRetrying || isStreaming || isProcessing}
                  style={{ alignSelf: 'flex-start' }}
                  label={isRetrying ? 'Retrying...' : 'Retry'}
                />
              </div>
            </div>
          )}
          {isProcessing && <SystemMessageLoader />}
          <div ref={messagesEndRef} />
        </div>
      </div>
    </div>
  );
};

export default ChatPanelDetails;
