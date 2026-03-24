import { carterColors, Typography } from 'shyftlabs-dsl';
import { Sparkles } from 'lucide-react';
import useUser from '@/contexts/user-data/user-data.hook';
import { CHAT_SUGGESTED_ACTIONS } from '@/modules/chat-agent/helper/chat-agent-helper';
import LoadingDots from '@/components/loading-dots/loading-dots.component';
import ChatPanelHeader from '../../common/chat-panel-header/chat-panel-header.component';
import styles from './chat-panel-home.module.scss';

type TChatPanelHome = {
  onMinimize: () => void;
  onSendMessage: (message: string) => void;
  isLoading?: boolean;
  onMenuItemClick?: (item: 'all-chats' | 'carter-ai') => void;
};

const ChatPanelHome: React.FC<TChatPanelHome> = props => {
  const { onMinimize, onSendMessage, isLoading = false, onMenuItemClick } = props;
  const { user } = useUser();
  const onSuggestionClick = (item: string) => {
    onSendMessage(item);
  };
  return (
    <div className={styles.container}>
      <ChatPanelHeader title="Ask Carter" isHomePage onMinimize={onMinimize} onMenuItemClick={onMenuItemClick} />
      <div className={styles.body_container}>
        <div className={styles.welcome_section}>
          <div className={styles.greeting}>
            <Typography variant="body-semibold" color={carterColors['brand-500']}>
              Hi {user?.firstName || user?.name}
            </Typography>
            <Typography fontSize="x3l" variant="h1-medium" color={carterColors['text-900']}>
              How can we assist you today ?
            </Typography>
          </div>
        </div>
        <div className={styles.suggestions_section}>
          <Typography variant="caption-semibold" color={carterColors['text-900']}>
            Suggested
          </Typography>
          <div className={styles.suggestions_list}>
            {CHAT_SUGGESTED_ACTIONS.map(item => (
              <button
                key={item}
                className={styles.suggestion_item}
                onClick={() => onSuggestionClick(item)}
                disabled={isLoading}
              >
                <div className={styles.sparkle_icon}>
                  <Sparkles size={13.714} />
                </div>
                <Typography variant="body-regular" color={carterColors['text-900']}>
                  {item}
                </Typography>
              </button>
            ))}
          </div>
          {isLoading && <LoadingDots variant="inline" text="Starting new conversation" />}
        </div>
      </div>
    </div>
  );
};

export default ChatPanelHome;
