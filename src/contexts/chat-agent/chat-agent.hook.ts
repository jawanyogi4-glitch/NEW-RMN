import { useContext } from 'react';
import { ChatAgentContext } from './chat-agent.provider';

const useChatAgent = () => useContext(ChatAgentContext);

export default useChatAgent;
