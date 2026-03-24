import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from './loading-dots.module.scss';

interface LoadingDotsProps {
  text?: string;
  variant?: 'inline' | 'message'; // Different styling variants
  className?: string;
}

const LoadingDots: React.FC<LoadingDotsProps> = ({ text = 'Loading...', variant = 'inline', className }) => {
  if (variant === 'message') {
    return (
      <div className={`${styles.message_container} ${className || ''}`}>
        <div>
          <div className={styles.loading_dots}>
            <span></span>
            <span></span>
            <span></span>
          </div>
          {text && (
            <div className={styles.loading_text}>
              <Typography variant="caption-regular" color={carterColors['text-600']}>
                {text}
              </Typography>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`${styles.inline_container} ${className || ''}`}>
      <div className={styles.loading_dots}>
        <span></span>
        <span></span>
        <span></span>
      </div>
      {text && (
        <div className={styles.loading_text}>
          <Typography variant="caption-regular" color={carterColors['text-600']}>
            {text}
          </Typography>
        </div>
      )}
    </div>
  );
};

export default LoadingDots;
