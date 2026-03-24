import React from 'react';
import { Button as CarterButton, Typography, carterColors } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './shared-wallet-message.module.scss';

interface ISharedWalletMessageProps {
  onCreateClick: () => void;
  onCloseClick: () => void;
}

const SharedWalletMessage: React.FC<ISharedWalletMessageProps> = ({ onCreateClick, onCloseClick }) => {
  return (
    <div className={styles.container}>
      <div className={styles.message_card}>
        <div className={styles.content}>
          <div className={styles.text_content}>
            <Typography variant="body-semibold" color={carterColors['brand-600']}>
              💡 You have multiple ad items in this campaign funded by the same wallet.
            </Typography>
            <Typography variant="body-medium" color={carterColors['text-800']}>
              Consider grouping them into a Shared Wallet to enable automatic budget optimization, where underperforming
              items can share their unused budget with high-performers.
            </Typography>
            <CarterButton
              label="Create Shared Wallet"
              variant="text-only"
              size="small"
              onClick={onCreateClick}
              className={styles.create_button}
            />
          </div>
          <button className={styles.close_button} onClick={onCloseClick} aria-label="Close message">
            <CloseIcon size={16} color={carterColors['text-900']} />
          </button>
        </div>
      </div>
    </div>
  );
};

export default SharedWalletMessage;
