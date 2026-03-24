import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { SquareCheck } from 'lucide-react';
import { SocialCompProps } from '../../helpers/social';
import styles from './requires-attention.module.scss';

interface RequiresAttentionProps extends SocialCompProps {
  status?: 'good' | 'warning' | 'error';
  message?: string;
  showIcon?: boolean;
  showLabel?: boolean;
}

export const RequiresAttentionComponent: React.FC<RequiresAttentionProps> = ({
  status = 'good',
  message = 'Everything Looks Good! No Issues Found.',
  showIcon = true,
  showLabel = true,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'warning':
        return {
          iconColor: carterColors['yellow-500'],
          backgroundColor: carterColors['yellow-200'],
          textColor: carterColors['yellow-700'],
        };
      case 'error':
        return {
          iconColor: carterColors['red-500'],
          backgroundColor: carterColors['red-200'],
          textColor: carterColors['red-700'],
        };
      case 'good':
      default:
        return {
          iconColor: carterColors['green-700'],
          textColor: carterColors['text-700'],
        };
    }
  };

  const statusConfig = getStatusConfig();

  return (
    <div className={styles.container}>
      {showLabel && (
        <div className={styles.header_container}>
          <Typography variant="body-large-semibold" color={carterColors['text-900']}>
            Requires Attention
          </Typography>
        </div>
      )}

      <div className={styles.status_container}>
        <div className={styles.status_content} style={{ backgroundColor: statusConfig.backgroundColor }}>
          {showIcon && (
            <div className={styles.icon_container}>
              <SquareCheck size={25} color={statusConfig.iconColor} />
            </div>
          )}
          <Typography variant="body-large-semibold" color={statusConfig.textColor}>
            {message}
          </Typography>
        </div>
      </div>
    </div>
  );
};
