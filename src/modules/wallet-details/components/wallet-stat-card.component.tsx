import React from 'react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import styles from '../styles/wallet-stat-card.module.scss';

interface WalletStatCardProps {
  title: string;
  value: React.ReactNode;
  description?: React.ReactNode;
  className?: string;
}

const WalletStatCard: React.FC<WalletStatCardProps> = ({ title, value, description, className }) => {
  return (
    <div className={`${styles.container} ${className ?? ''}`}>
      <Typography variant="caption-medium" color={carterColors['text-600']}>
        {title}
      </Typography>
      {typeof value === 'string' ? (
        <Typography variant="h3-semibold" color={carterColors['text-900']}>
          {value}
        </Typography>
      ) : (
        value
      )}
      {description &&
        (typeof description === 'string' ? (
          <Typography variant="caption-medium" color={carterColors['text-600']}>
            {description}
          </Typography>
        ) : (
          description
        ))}
    </div>
  );
};

export default WalletStatCard;
