import React from 'react';
import { Typography } from 'shyftlabs-dsl';
import { carterColors } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './success-dialog.module.scss';

export interface SuccessDialogProps {
  title: string;
  message: string;
  onClose: () => void;
  icon?: React.ReactNode;
}

const SuccessDialog: React.FC<SuccessDialogProps> = ({ title, message, onClose, icon = '🎉' }) => {
  return (
    <div className={styles.container}>
      <div className={styles.content}>
        {/* Celebration Icon */}
        <div className={styles.icon_container}>
          <div className={styles.celebration_icon}>{icon}</div>
        </div>

        {/* Success Title */}
        <Typography variant="body-large-semibold" color={carterColors['text-800']}>
          {title}
        </Typography>

        {/* Success Message */}
        <Typography variant="body-medium" color={carterColors['brand-500']} textAlign="center">
          {message}
        </Typography>
      </div>

      {/* Close Button */}
      <button className={styles.close_button} onClick={onClose} type="button">
        <CloseIcon size={16} />
      </button>
    </div>
  );
};

export default SuccessDialog;
