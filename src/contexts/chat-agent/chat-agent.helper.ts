import { Maybe } from 'types';
import { ChatAgentTabType } from '@/modules/chat-agent/helper/chat-agent-helper';

export type ChatPanelState = {
  activeTab: ChatAgentTabType;
  selectedThreadId: string | undefined;
  isCreatingNewConversation: boolean;
};

export type TChatAgentContext = {
  isVisible: boolean;
  chatContext?: TChatContext;
  panelState: ChatPanelState;
  showChatAgent: () => void;
  closeChatAgent: () => void;
  setChatContext: (value: TChatContext) => void;
  removeChatContext: () => void;
  setPanelState: (updates: Partial<ChatPanelState>) => void;
};

export enum AgentContextType {
  CAMPAIGN = 'campaign',
  AD_ITEM = 'ad-item',
  CREATIVE = 'creative',
}

export type TChatContext = {
  id: Maybe<string | number>;
  name: Maybe<string>;
  type: AgentContextType;
  contextForAgent?: string;
};

export const constructChatAgentContext = (context: TChatContext) => {
  const { type, id, name } = context;
  switch (type) {
    case AgentContextType.CAMPAIGN:
      return `**This conversation is mainly focused on:**: **"${name}"** Campaign ID: **"${id}"**
**Everything you explain or suggest should relate to this campaign.**`;
    case AgentContextType.AD_ITEM:
      return `**This conversation is mainly focused on:**: **"${name}"** Ad Item ID: **"${id}"**
**Everything you explain or suggest should relate to this ad item.**`;
    case AgentContextType.CREATIVE:
      return `**This conversation is mainly focused on:**: **"${name}"** Creative ID: **"${id}"**
**Everything you explain or suggest should relate to this creative.**`;
  }
};
