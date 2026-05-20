import { useState, useCallback, useRef, useEffect } from 'react';
import ChatAgentService from '@/services/chat-agent/chat-agent.service';
import logger from '@/common/logger';
import useAccount from '@/contexts/account/account-data.hook';
import StorageService from '@/services/storage/storage.service';
import { ChatStreamingHelper, StreamingMessage, StreamingState } from '../helper/chat-streaming.helper';
import { ChatAgentErrorType, ChatAgentRole, ChatMessageType } from '../helper/chat-agent-helper';
import { AttachmentFile } from '../helper/chat-attachment.helper';

interface UseChatStreamingProps {
  threadId?: string;
  initialMessages?: ChatMessageType[];
  chatAgentService: ChatAgentService;
  additionalContext?: string;
  userId?: string;
  canReconnect?: boolean;
}

interface UseChatStreamingReturn {
  messages: StreamingMessage[];
  sendMessage: (message: string, attachments?: AttachmentFile[]) => Promise<void>;
  isStreaming: boolean;
  isProcessing: boolean;
  threadId: string | null;
  threadTitle: string | null;
  updateMessages: (messages: ChatMessageType[]) => void;
  clearMessages: () => void;
  error: string | null;
  agentError: ChatAgentErrorType;
  networkError: boolean;
  retryLastMessage: () => Promise<void>;
}

type PendingStreamState = {
  threadId?: string;
  messageId?: string;
};

const readPendingStreamState = (): PendingStreamState | null => {
  try {
    const raw = new StorageService().getStorage('CHAT_MESSAGE_ID', '{}');
    const parsed = JSON.parse(raw) as PendingStreamState;
    return parsed;
  } catch {
    return null;
  }
};

const writePendingStreamState = (patch: Partial<PendingStreamState>): void => {
  const existing = readPendingStreamState() || {};
  new StorageService().setStorage('CHAT_MESSAGE_ID', JSON.stringify({ ...existing, ...patch }));
};

const clearPendingStreamState = (): void => {
  new StorageService().removeStorage('CHAT_MESSAGE_ID');
};

export const useChatStreaming = ({
  threadId: initialThreadId,
  initialMessages = [],
  chatAgentService,
  additionalContext,
  userId,
  canReconnect = true,
}: UseChatStreamingProps): UseChatStreamingReturn => {
  const { timeZone } = useAccount();
  const [state, setState] = useState<StreamingState>({
    messages: [],
    currentStreamingMessageId: null,
    isStreaming: false,
    isProcessing: false, // Initialize isProcessing state
    threadId: initialThreadId || null,
    threadTitle: null,
  });

  const [error, setError] = useState<string | null>(null);
  const [agentError, setAgentError] = useState<ChatAgentErrorType>(null);
  const [networkError, setNetworkError] = useState<boolean>(false);
  const [lastUserMessage, setLastUserMessage] = useState<string | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);
  const hasAttemptedReconnectRef = useRef<boolean>(false);

  // Reset state when threadId prop changes
  useEffect(() => {
    setState(prev => ({
      ...prev,
      threadId: initialThreadId || null,
      // Clear messages when switching to a new thread context
      messages: initialThreadId !== prev.threadId ? [] : prev.messages,
      threadTitle: initialThreadId !== prev.threadId ? null : prev.threadTitle,
      isProcessing: false, // Reset processing state when thread changes
    }));
  }, [initialThreadId]);

  // Initialize messages from props
  useEffect(() => {
    if (initialMessages.length > 0) {
      const streamingMessages = initialMessages.map(ChatStreamingHelper.convertToStreamingMessage);
      setState(prev => ({
        ...prev,
        messages: streamingMessages,
      }));
    }
  }, [initialMessages]);

  // Update messages from external source (e.g., when loading thread)
  const updateMessages = useCallback((messages: ChatMessageType[]) => {
    const streamingMessages = messages.map(ChatStreamingHelper.convertToStreamingMessage);
    setState(prev => ({
      ...prev,
      messages: streamingMessages,
    }));
  }, []);

  // Add a single message
  const _addMessage = useCallback((message: StreamingMessage) => {
    setState(prev => ({
      ...prev,
      messages: [...prev.messages, message],
    }));
  }, []);

  // Clear all messages
  const clearMessages = useCallback(() => {
    setState(prev => ({
      ...prev,
      messages: [],
      currentStreamingMessageId: null,
      isStreaming: false,
      // Reset thread ID when clearing messages (for new conversations)
      threadId: null,
      threadTitle: null,
    }));
  }, []);

  // Update specific message by ID
  const updateMessageById = useCallback(
    (messageId: string, updater: (message: StreamingMessage) => StreamingMessage) => {
      setState(prev => ({
        ...prev,
        messages: prev.messages.map(msg => (msg.id === messageId ? updater(msg) : msg)),
      }));
    },
    [],
  );

  const addUserMessage = useCallback((content: string, format?: 'text' | 'file'): StreamingMessage => {
    const userMessage: StreamingMessage = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content,
      createdAt: new Date().toISOString(),
      isStreaming: false,
      isComplete: true,
      format: format || 'text',
    };

    setState(prev => ({
      ...prev,
      messages: [...prev.messages, userMessage],
    }));

    return userMessage;
  }, []);

  const handleNetworkError = useCallback((error: Error) => {
    const isNetworkError =
      error.name === 'TypeError' ||
      error.message.includes('network') ||
      error.message.includes('fetch') ||
      error.message.includes('NetworkError') ||
      error.message.includes('Failed to fetch');

    if (isNetworkError) {
      setNetworkError(true);
      setError(null); // Clear generic error
    } else {
      setError(error.message);
      setNetworkError(false);
    }
  }, []);

  // Handle streaming response
  const handleStreamingResponse = useCallback(
    async (response: Response, tempUserMessage: StreamingMessage) => {
      try {
        const reader = ChatStreamingHelper.createStreamReader(response);
        let assistantMessageId: string | null = null;
        let assistantMessageCreated = false;
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        let hasReceivedContent = false;

        await ChatStreamingHelper.processStream(reader, {
          onUserMessage: serverMessage => {
            // Handle user message updates - can be text message or file messages
            setState(prev => {
              const existingMessage = prev.messages.find(msg => msg.id === serverMessage.id);

              if (existingMessage) {
                return {
                  ...prev,
                  messages: prev.messages.map(msg =>
                    msg.id === serverMessage.id ? ChatStreamingHelper.convertToStreamingMessage(serverMessage) : msg,
                  ),
                  threadId: prev.threadId || serverMessage.threadId,
                };
              } else {
                const newMessage = ChatStreamingHelper.convertToStreamingMessage(serverMessage);

                if (newMessage.format === 'file' && newMessage.role !== ChatAgentRole.USER) {
                  newMessage.role = ChatAgentRole.USER;
                }

                if (!newMessage.format || newMessage.format === 'text') {
                  return {
                    ...prev,
                    messages: prev.messages.map(msg => (msg.id === tempUserMessage.id ? newMessage : msg)),
                    threadId: prev.threadId || serverMessage.threadId,
                  };
                } else {
                  // This is a file message from server - we already have local ones, so ignore
                  // Just update threadId
                  return {
                    ...prev,
                    threadId: prev.threadId || serverMessage.threadId,
                  };
                }
              }
            });

            // Persist threadId so we can reopen the drawer into the correct thread, even if the stream is aborted early.
            if (serverMessage?.threadId) {
              writePendingStreamState({ threadId: serverMessage.threadId });
            }
          },

          onHeartbeat: (messageId?: string) => {
            // Keep processing state true while receiving heartbeats (before first token)
            if (!assistantMessageCreated) {
              setState(prev => ({
                ...prev,
                isProcessing: true,
              }));
            }

            // Some backends emit heartbeats with a messageId before the first token.
            if (messageId) {
              writePendingStreamState({ messageId });
            }
          },

          onToken: (messageId, token) => {
            // Create assistant message if first token
            if (!assistantMessageCreated) {
              setState(prev => {
                const existingAssistantMessage = prev.messages.find(msg => msg.id === messageId && msg.role === 'assistant');
                const nextMessages = existingAssistantMessage
                  ? prev.messages
                  : [...prev.messages, ChatStreamingHelper.createStreamingMessage(messageId)];

                return {
                  ...prev,
                  messages: nextMessages,
                  currentStreamingMessageId: messageId,
                  isStreaming: true,
                  isProcessing: false,
                };
              });
              assistantMessageCreated = true;
              hasReceivedContent = true;
            }

            // Append token to assistant message
            updateMessageById(messageId, msg => ChatStreamingHelper.appendTokenToMessage(msg, token));
            assistantMessageId = messageId;

            // Persist messageId so we can reconnect on drawer reopen.
            writePendingStreamState({ messageId });
          },

          onElement: (messageId, elementData) => {
            if (!assistantMessageCreated) {
              setState(prev => {
                const existingAssistantMessage = prev.messages.find(msg => msg.id === messageId && msg.role === 'assistant');
                const nextMessages = existingAssistantMessage
                  ? prev.messages
                  : [...prev.messages, ChatStreamingHelper.createStreamingMessage(messageId)];

                return {
                  ...prev,
                  messages: nextMessages,
                  currentStreamingMessageId: messageId,
                  isStreaming: true,
                  isProcessing: false,
                };
              });
              assistantMessageCreated = true;
              hasReceivedContent = true;
              assistantMessageId = messageId;
            }

            updateMessageById(messageId, msg => ChatStreamingHelper.addElementToMessage(msg, elementData));

            // Persist messageId so we can reconnect on drawer reopen.
            writePendingStreamState({ messageId });
          },

          onTitleUpdate: title => {
            setState(prev => ({
                ...prev,
              threadTitle: title,
            }));
          },

          onAgentError: (messageId, errorData) => {
            logger.error('Agent error:', errorData);

            // Create or update assistant message with error
            if (!assistantMessageCreated) {
              const errorMessage = ChatStreamingHelper.createAgentErrorMessage(messageId, errorData);
              setState(prev => ({
                ...prev,
                messages: [...prev.messages, errorMessage],
                currentStreamingMessageId: null,
                isStreaming: false,
                isProcessing: false,
              }));
            } else {
              // Mark existing message with error
              updateMessageById(messageId, msg => ChatStreamingHelper.markMessageWithAgentError(msg, errorData));
              setState(prev => ({
                ...prev,
                currentStreamingMessageId: null,
                isStreaming: false,
                isProcessing: false,
              }));
            }

            // Set agent error state for retry functionality
            setAgentError({ messageId, error: errorData });
          },

          onComplete: () => {
            // Mark assistant message as complete
            if (assistantMessageId) {
              updateMessageById(assistantMessageId, msg => ChatStreamingHelper.completeStreamingMessage(msg));
              setState(prev => ({
                ...prev,
                currentStreamingMessageId: null,
                isStreaming: false,
                isProcessing: false,
              }));
            }

            // Stream completed; clear pending reconnect state.
            clearPendingStreamState();
          },

          onError: error => {
            logger.error('Streaming error:', error);

            // Check if it's a network error
            handleNetworkError(error);

            setState(prev => ({
              ...prev,
              isStreaming: false,
              isProcessing: false,
              currentStreamingMessageId: null,
            }));
          },
        });
      } catch (error: any) {
        logger.error('Streaming error:', error);
        setError(error.message || 'Failed to process streaming response');
        setState(prev => ({
          ...prev,
          isStreaming: false,
          currentStreamingMessageId: null,
          isProcessing: false,
        }));
      }
    },
    [updateMessageById],
  );

  const reconnectIfNeeded = useCallback(async () => {
    if (!canReconnect) return;
    if (hasAttemptedReconnectRef.current) return;
    const pending = readPendingStreamState();
    if (!pending?.threadId || !pending?.messageId) return;

    const pendingAssistantMessage = state.messages.find(msg => msg.id === pending.messageId && msg.role === 'assistant');
    if (pendingAssistantMessage?.hasAgentError) return;

    // Only reconnect when we are viewing the same thread and we're not already streaming.
    if (!state.threadId || pending.threadId !== state.threadId) return;
    if (state.isStreaming || state.isProcessing) return;

    hasAttemptedReconnectRef.current = true;

    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();

    try {
      setState(prev => ({
        ...prev,
        isProcessing: true,
      }));

      const response = await chatAgentService.reconnectStream({
        messageId: pending.messageId,
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Use a dummy temp message so `onUserMessage` doesn't accidentally replace any real message.
      const dummyTempUserMessage: StreamingMessage = {
        id: `reconnect-${Date.now()}`,
        role: 'user',
        content: '',
        createdAt: new Date().toISOString(),
        isStreaming: false,
        isComplete: true,
      };
      await handleStreamingResponse(response, dummyTempUserMessage);
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      logger.error('Failed to reconnect stream:', err);
      hasAttemptedReconnectRef.current = false;
      setState(prev => ({
        ...prev,
        isStreaming: false,
        isProcessing: false,
        currentStreamingMessageId: null,
      }));
    }
  }, [
    canReconnect,
    chatAgentService,
    handleStreamingResponse,
    state.isProcessing,
    state.isStreaming,
    state.threadId,
    state.messages,
  ]);

  // Attempt reconnect on mount / when threadId becomes available (e.g. when opening the drawer back into a thread).
  useEffect(() => {
    reconnectIfNeeded();
  }, [reconnectIfNeeded]);

  const sendMessage = useCallback(
    async (message: string, attachments?: AttachmentFile[]) => {
      if ((!message.trim() && (!attachments || attachments.length === 0)) || state.isStreaming || state.isProcessing)
        return;

      setError(null);
      setAgentError(null);
      setNetworkError(false);
      setLastUserMessage(message);
      hasAttemptedReconnectRef.current = false;

      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create new abort controller
      abortControllerRef.current = new AbortController();

      try {
        // Set processing state first (before adding user message)
        setState(prev => ({
          ...prev,
          isProcessing: true,
        }));

        // Create local file messages FIRST (before text message)
        const localFileMessages: StreamingMessage[] = [];
        if (attachments && attachments.length > 0) {
          for (const attachment of attachments) {
            const fileMessage: StreamingMessage = {
              id: `temp-file-${Date.now()}-${Math.random()}`,
              role: 'user',
              content: JSON.stringify({
                filename: attachment.name,
                mimetype: attachment.file.type,
                encoding: 'base64',
                base64: await new Promise<string>((resolve, reject) => {
                  const reader = new FileReader();
                  reader.onload = () => {
                    const base64 = (reader.result as string).split(',')[1];
                    resolve(base64);
                  };
                  reader.onerror = reject;
                  reader.readAsDataURL(attachment.file);
                }),
              }),
              createdAt: new Date().toISOString(),
              isStreaming: false,
              isComplete: true,
              format: 'file',
            };
            localFileMessages.push(fileMessage);
          }
        }

        // Add local file messages first
        setState(prev => ({
          ...prev,
          messages: [...prev.messages, ...localFileMessages],
        }));

        // Then add text message
        const tempUserMessage = addUserMessage(message || ' ');

        const response = await chatAgentService.invokeAgentStream(
          {
            message,
            ...(state.threadId && { threadId: state.threadId }),
            timezone: timeZone,
            ...(additionalContext && { additionalContext }),
            ...(userId && { userId }),
          },
          abortControllerRef.current.signal,
          attachments,
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        // Handle streaming response
        await handleStreamingResponse(response, tempUserMessage);
      } catch (err) {
        if ((err as Error).name === 'AbortError') {
          // Request was cancelled
          setState(prev => ({
            ...prev,
            isProcessing: false,
          }));
          return;
        }

        handleNetworkError(err as Error);

        setState(prev => ({
          ...prev,
          isStreaming: false,
          isProcessing: false,
          currentStreamingMessageId: null,
        }));
      }
    },
    [
      state.isStreaming,
      state.isProcessing,
      state.threadId,
      chatAgentService,
      addUserMessage,
      handleStreamingResponse,
      additionalContext,
      userId,
      handleNetworkError,
      timeZone,
    ],
  );

  // Retry last message function
  const retryLastMessage = useCallback(async () => {
    if (!lastUserMessage) {
      logger.warn('No last user message to retry');
      return;
    }

    // Remove the error message from messages if it exists
    if (agentError) {
      setState(prev => ({
        ...prev,
        messages: prev.messages.filter(msg => msg.id !== agentError.messageId),
      }));
    }

    // Retry sending the last message
    await sendMessage(lastUserMessage);
  }, [lastUserMessage, agentError, sendMessage]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, []);

  return {
    messages: state.messages,
    isStreaming: state.isStreaming,
    isProcessing: state.isProcessing,
    threadId: state.threadId,
    threadTitle: state.threadTitle,
    sendMessage,
    updateMessages,
    clearMessages,
    error,
    agentError,
    networkError,
    retryLastMessage,
  };
};
