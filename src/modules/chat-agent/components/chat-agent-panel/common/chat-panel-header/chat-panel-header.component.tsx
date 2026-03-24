import { useState, useRef } from 'react';
import Image from 'next/image';
import { carterColors, Typography, Tooltip } from 'shyftlabs-dsl';
import { XIcon, MessageSquare, MessageSquarePlus, AlignRight } from '@/lib/icons';
import { Popover } from '@/lib/material-ui';
import EllipseIcon from '@/assets/images/chat-agent/Ellipse.svg';
import styles from './chat-panel-header.module.scss';

type TChatPanelHeader = {
  title: React.ReactNode;
  onMinimize?: () => void;
  leftAction?: React.ReactNode;
  isHomePage?: boolean;
  onMenuItemClick?: (item: 'all-chats' | 'carter-ai') => void;
};

const ChatPanelHeader: React.FC<TChatPanelHeader> = props => {
  const { isHomePage = false, title, onMinimize, leftAction, onMenuItemClick } = props;
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const handleMenuToggle = () => {
    setIsMenuOpen(prev => !prev);
  };

  const handleMenuItemClick = (item: 'all-chats' | 'carter-ai') => {
    onMenuItemClick?.(item);
    setIsMenuOpen(false);
  };

  return (
    <div className={styles.container}>
      <div className={styles.left_section}>
        {leftAction && <div className={styles.left_action}>{leftAction}</div>}
        <div className={styles.brand_section}>
          <Image src={EllipseIcon} width={18} height={18} alt="Carter AI" />
          {typeof title === 'string' ? (
            <Typography variant="body-medium" color={carterColors['text-900']}>
              {title}
            </Typography>
          ) : (
            title
          )}
        </div>
      </div>
      <div className={styles.actions}>
        {!isHomePage && (
          <Tooltip title="New Chat" variant="secondary">
            <button type="button" className={styles.create_button} onClick={() => handleMenuItemClick('carter-ai')}>
              <MessageSquarePlus size={18} />
            </button>
          </Tooltip>
        )}
        <Tooltip title="More Options" variant="secondary">
          <button ref={menuButtonRef} type="button" className={styles.menu_button} onClick={handleMenuToggle}>
            <AlignRight size={18} />
          </button>
        </Tooltip>
        <Tooltip title="Close" variant="secondary">
          <button type="button" className={styles.close_button} onClick={onMinimize}>
            <XIcon size={18} />
          </button>
        </Tooltip>
      </div>

      <Popover
        open={isMenuOpen}
        anchorEl={menuButtonRef.current}
        onClose={() => setIsMenuOpen(false)}
        anchorOrigin={{
          vertical: 'bottom',
          horizontal: 'right',
        }}
        transformOrigin={{
          vertical: 'top',
          horizontal: 'right',
        }}
        slotProps={{
          paper: {
            sx: {
              marginTop: '4px',
              borderRadius: '6px',
              boxShadow: '0px 4px 8px 3px rgba(0, 0, 0, 0.05), 0px 1px 3px 0px rgba(0, 0, 0, 0.05)',
            },
          },
        }}
      >
        <div className={styles.menu_dropdown}>
          <button type="button" className={styles.menu_item} onClick={() => handleMenuItemClick('all-chats')}>
            <MessageSquare size={18} />
            <Typography variant="body-medium" color={carterColors['text-800']}>
              All Chats
            </Typography>
          </button>
          <button type="button" className={styles.menu_item} onClick={() => handleMenuItemClick('carter-ai')}>
            <Image src={EllipseIcon} width={18} height={18} alt="Carter AI" />
            <Typography variant="body-medium" color={carterColors['text-800']}>
              Carter AI
            </Typography>
          </button>
        </div>
      </Popover>
    </div>
  );
};

export default ChatPanelHeader;
