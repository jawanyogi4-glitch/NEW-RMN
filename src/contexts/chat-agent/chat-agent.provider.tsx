import React, { PropsWithChildren, useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/router';
import { ChatAgentTabType } from '@/modules/chat-agent/helper/chat-agent-helper';
import ROUTES from '@/common/routes';
import {
  AgentContextType,
  constructChatAgentContext,
  TChatAgentContext,
  TChatContext,
  ChatPanelState,
} from './chat-agent.helper';

const DEFAULT_PANEL_STATE: ChatPanelState = {
  activeTab: ChatAgentTabType.HOME,
  selectedThreadId: undefined,
  isCreatingNewConversation: false,
};

export const ChatAgentContext = React.createContext<TChatAgentContext>({
  isVisible: false,
  panelState: DEFAULT_PANEL_STATE,
  showChatAgent: () => {},
  closeChatAgent: () => {},
  setChatContext: () => {},
  removeChatContext: () => {},
  setPanelState: () => {},
});

const ChatAgentProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const router = useRouter();
  const [isVisible, setIsVisible] = useState<boolean>(false);
  const [chatContext, setChatContext] = useState<TChatContext>();
  const [panelState, setPanelStateInternal] = useState<ChatPanelState>(DEFAULT_PANEL_STATE);

  const closeChatAgent = () => {
    setIsVisible(false);
  };

  const showChatAgent = () => {
    setIsVisible(true);
  };

  const updateChatContext = (context: TChatContext) => {
    const contextForAgent = constructChatAgentContext(context);
    const isContextChanging = !chatContext || chatContext.id !== context.id || chatContext.type !== context.type;

    setChatContext({ ...context, contextForAgent });

    // Reset panel to home when entering a new context (e.g., navigating to a campaign from a non-context page)
    if (isContextChanging) {
      setPanelStateInternal(DEFAULT_PANEL_STATE);
    }
  };

  const removeChatContext = () => setChatContext(undefined);

  const setPanelState = useCallback((updates: Partial<ChatPanelState>) => {
    setPanelStateInternal(prev => ({ ...prev, ...updates }));
  }, []);

  // Reset chat panel to home when leaving a context page
  const resetPanelToHome = useCallback(() => {
    removeChatContext();
    setPanelState(DEFAULT_PANEL_STATE);
  }, [setPanelState]);

  useEffect(() => {
    const handleRouteChange = (url: string) => {
      if (!chatContext) return;

      const urlObj = new URL(url, globalThis.location.origin);
      const targetQueryId = urlObj.searchParams.get('id');
      const targetCreativeId = urlObj.searchParams.get('creativeId');
      const pathname = urlObj.pathname;

      const pathSegments = pathname.split('/').filter(Boolean);
      const lastSegment = pathSegments.at(-1);
      const hasPathId = lastSegment && /^\d+$/.test(lastSegment);

      if (chatContext.type === AgentContextType.CAMPAIGN) {
        // Regular campaigns use query param id, social campaigns use path segment id
        const isRegularCampaignRoute = pathname.includes(ROUTES.CAMPAIGN.BASE) && targetQueryId;
        const isSocialCampaignRoute = pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_BASE) && hasPathId;
        if (!isRegularCampaignRoute && !isSocialCampaignRoute) {
          resetPanelToHome();
        }
      } else if (chatContext.type === AgentContextType.AD_ITEM) {
        const isRegularAdItemRoute =
          (pathname.includes(ROUTES.AD_ITEM.BASE) ||
            pathname.includes(ROUTES.AD_ITEM.VIEW) ||
            pathname.includes(ROUTES.AD_ITEM.EDIT)) &&
          targetQueryId;
        const isSocialAdItemRoute = pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_BASE) && hasPathId;
        if (!isRegularAdItemRoute && !isSocialAdItemRoute) {
          resetPanelToHome();
        }
      } else if (chatContext.type === AgentContextType.CREATIVE) {
        const isRegularCreativeRoute =
          (pathname.includes(ROUTES.CREATIVE.VIEW_CREATIVE) ||
            pathname.includes(ROUTES.CREATIVE.EDIT_CREATIVE) ||
            pathname.includes(ROUTES.CREATIVE.ADD_CREATIVE)) &&
          targetCreativeId;
        const isSocialCreativeRoute =
          (pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_BASE) ||
            pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE) ||
            pathname.includes(ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT)) &&
          hasPathId;
        if (!isRegularCreativeRoute && !isSocialCreativeRoute) {
          resetPanelToHome();
        }
      }
    };

    router.events.on('routeChangeStart', handleRouteChange);

    return () => {
      router.events.off('routeChangeStart', handleRouteChange);
    };
  }, [router.events, chatContext, resetPanelToHome]);

  const contextValue: TChatAgentContext = useMemo(
    () => ({
      isVisible,
      chatContext,
      panelState,
      showChatAgent,
      closeChatAgent,
      setChatContext: updateChatContext,
      removeChatContext,
      setPanelState,
    }),
    [isVisible, chatContext, panelState, setPanelState],
  );

  return <ChatAgentContext.Provider value={contextValue}>{children}</ChatAgentContext.Provider>;
};

export default ChatAgentProvider;
