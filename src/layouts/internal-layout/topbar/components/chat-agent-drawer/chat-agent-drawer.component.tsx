import useChatAgent from '@/contexts/chat-agent/chat-agent.hook';
import ChatAgentPanel from '@/modules/chat-agent/components/chat-agent-panel/chat-agent-panel.component';
import { Drawer } from '@/lib/material-ui';
import { useDrawerResize } from './chat-agent-drawer.hook';
import styles from './chat-agent-drawer.module.scss';

const ChatAgentDrawer: React.FC = () => {
  const { isVisible, closeChatAgent } = useChatAgent();
  const { drawerWidth, isResizing, handlePointerDown, handleKeyDown, resizeOverlayStyle } = useDrawerResize();

  return (
    <Drawer
      open={isVisible}
      onClose={closeChatAgent}
      anchor="right"
      classes={{
        paper: styles.container,
      }}
      PaperProps={{
        style: {
          // @ts-ignore - CSS variable for dynamic width
          '--drawer-width': `${drawerWidth}dvw`,
        },
      }}
      SlideProps={{
        direction: 'left',
      }}
    >
      {isResizing && <div style={resizeOverlayStyle} />}

      <div className={styles.resize_handle_container}>
        <button
          type="button"
          className={styles.resize_handle}
          onPointerDown={handlePointerDown}
          onKeyDown={handleKeyDown}
          aria-label={`Resize chat panel. Current width: ${Math.round(drawerWidth)}%. Use arrow keys to adjust.`}
          data-resizing={isResizing}
          tabIndex={0}
        >
          <div className={styles.resize_indicator} />
        </button>
      </div>
      <ChatAgentPanel onMinimize={closeChatAgent} />
    </Drawer>
  );
};

export default ChatAgentDrawer;
