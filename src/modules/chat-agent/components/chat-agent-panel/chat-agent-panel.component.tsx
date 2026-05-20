import { useState, useMemo, useEffect } from 'react';
import ChatAgentService from '@/services/chat-agent/chat-agent.service';
import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import useUser from '@/contexts/user-data/user-data.hook';
import logger from '@/common/logger';
import { AttachmentFile } from '../../helper/chat-attachment.helper';
import { ChatAgentTabType } from '../../helper/chat-agent-helper';
import { useChatStreaming } from '../../hooks/use-chat-streaming.hook';
import styles from './chat-agent-panel.module.scss';
import ChatPanelInput from './common/chat-panel-input/chat-panel-input.component';
import ChatPanelHome from './tabs/chat-panel-home/chat-panel-home.component';
import ChatPanelMessages from './tabs/chat-panel-messages/chat-panel-messages.component';
import ChatPanelDetails from './tabs/chat-panel-details/chat-panel-details.component';

type TChatAgentPanel = {
  onMinimize: () => void;
};

const ChatAgentPanel: React.FC<TChatAgentPanel> = props => {
  const { onMinimize } = props;
  const { chatContext, panelState, setPanelState } = useChatAgent();
  const { user } = useUser();
  const { activeTab, selectedThreadId, isCreatingNewConversation } = panelState;
  const [messagesRefreshKey, setMessagesRefreshKey] = useState<number>(0);
  const [isThreadHydrated, setIsThreadHydrated] = useState<boolean>(false);

  const chatAgentService = useMemo(
    () => new ChatAgentService(),
    [],
  );

  // For new conversations (no selectedThreadId), don't pass any threadId to useChatStreaming
  // For existing conversations (selectedThreadId exists), pass it to load the conversation
  const {
    messages,
    sendMessage,
    isStreaming,
    isProcessing,
    threadId: currentThreadIdRaw,
    threadTitle,
    error: streamingError,
    agentError,
    networkError,
    retryLastMessage,
    updateMessages,
    clearMessages,
  } = useChatStreaming({
    threadId: selectedThreadId && !isCreatingNewConversation ? selectedThreadId : undefined,
    chatAgentService,
    additionalContext: chatContext?.contextForAgent,
    userId: user?.id,
    canReconnect: !selectedThreadId || isCreatingNewConversation || isThreadHydrated,
  });

  // Convert null to undefined for consistency
  const currentThreadId = currentThreadIdRaw || undefined;

  const handleThreadSelect = (threadId: string) => {
    setIsThreadHydrated(false);
    setPanelState({
      selectedThreadId: threadId,
      isCreatingNewConversation: false,
      activeTab: ChatAgentTabType.MESSAGES,
    });
  };

  const handleBackToMessages = () => {
    setIsThreadHydrated(false);
    setPanelState({
      selectedThreadId: undefined,
      isCreatingNewConversation: false,
    });
    setMessagesRefreshKey(prev => prev + 1);
  };

  const startNewConversation = () => {
    setIsThreadHydrated(false);
    setPanelState({
      selectedThreadId: undefined,
      isCreatingNewConversation: true,
    });
    clearMessages();
  };

  const handleTabChange = (newTab: ChatAgentTabType) => {
    const updates: Partial<typeof panelState> = { activeTab: newTab };

    if (newTab === ChatAgentTabType.HOME || newTab === ChatAgentTabType.MESSAGES) {
      updates.isCreatingNewConversation = false;
      if (newTab === ChatAgentTabType.HOME) {
        updates.selectedThreadId = undefined;
        setIsThreadHydrated(false);
      }
    }

    setPanelState(updates);

    if (newTab === ChatAgentTabType.MESSAGES && activeTab !== ChatAgentTabType.MESSAGES) {
      setMessagesRefreshKey(prev => prev + 1);
    }
  };

  const handleSendMessage = async (message: string, attachments?: AttachmentFile[]) => {
    try {
      if (activeTab === ChatAgentTabType.HOME || (activeTab === ChatAgentTabType.MESSAGES && !selectedThreadId)) {
        startNewConversation();
      }

      await sendMessage(message, attachments);
    } catch (error) {
      logger.error('Failed to send message:', error);
      setPanelState({ isCreatingNewConversation: false });
    }
  };

  useEffect(() => {
    if (
      currentThreadId &&
      isCreatingNewConversation &&
      (activeTab === ChatAgentTabType.HOME || activeTab === ChatAgentTabType.MESSAGES)
    ) {
      setPanelState({
        selectedThreadId: currentThreadId,
        activeTab: ChatAgentTabType.MESSAGES,
        isCreatingNewConversation: false,
      });
      setMessagesRefreshKey(prev => prev + 1);
    }
  }, [currentThreadId, isCreatingNewConversation, activeTab, setPanelState]);

  useEffect(() => {
    if (selectedThreadId && !isCreatingNewConversation) {
      setIsThreadHydrated(false);
    }
  }, [selectedThreadId, isCreatingNewConversation]);

  const isThreadDetailsView = selectedThreadId !== undefined && !isCreatingNewConversation;
  const showInput = activeTab !== ChatAgentTabType.MESSAGES || isThreadDetailsView; // Show input on all tabs except help

  const handleMenuItemClick = (item: 'all-chats' | 'carter-ai') => {
    if (item === 'all-chats') {
      handleTabChange(ChatAgentTabType.MESSAGES);
      setIsThreadHydrated(false);
      setPanelState({
        selectedThreadId: undefined,
        activeTab: ChatAgentTabType.MESSAGES,
        isCreatingNewConversation: false,
      });
    } else if (item === 'carter-ai') {
      handleTabChange(ChatAgentTabType.HOME);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.chat_window}>
        {isThreadDetailsView && activeTab === ChatAgentTabType.MESSAGES && selectedThreadId ? (
          <div className={styles.chat_content}>
            <ChatPanelDetails
              isStreaming={isStreaming}
              isProcessing={isProcessing}
              threadId={selectedThreadId}
              onBack={handleBackToMessages}
              onMinimize={onMinimize}
              messages={messages}
              threadTitle={threadTitle || undefined}
              streamingError={streamingError}
              agentError={agentError}
              networkError={networkError}
              onRetry={retryLastMessage}
              onThreadDataLoaded={messages => {
                updateMessages(messages);
                setIsThreadHydrated(true);
              }}
              onMenuItemClick={handleMenuItemClick}
            />
          </div>
        ) : (
          <div className={styles.chat_content}>
            {activeTab === ChatAgentTabType.HOME && (
              <ChatPanelHome
                onMinimize={onMinimize}
                onSendMessage={handleSendMessage}
                isLoading={isCreatingNewConversation && (isStreaming || isProcessing)}
                onMenuItemClick={handleMenuItemClick}
              />
            )}
            {activeTab === ChatAgentTabType.MESSAGES && (
              <ChatPanelMessages
                onMinimize={onMinimize}
                onThreadSelect={handleThreadSelect}
                refreshKey={messagesRefreshKey}
                onMenuItemClick={handleMenuItemClick}
              />
            )}
          </div>
        )}
        {showInput && (
          <div className={styles.input_container}>
            <ChatPanelInput onSendMessage={handleSendMessage} loading={isStreaming || isProcessing} />
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatAgentPanel;
