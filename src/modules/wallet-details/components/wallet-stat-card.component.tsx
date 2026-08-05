import React from 'react';
import { Card, carterColors, Typography } from 'carter-dsl';
import styles from '../styles/wallet-stat-card.module.scss';

interface WalletStatCardProps {
  title: string;
  value: React.ReactNode;
  variant?: 'brand' | 'active' | 'alert' | 'warning';
  description?: React.ReactNode;
}

const WalletStatCard: React.FC<WalletStatCardProps> = ({ title, value, variant, description }) => {
  return (
    <Card className={styles.container}>
      <Typography variant="label-default" color={carterColors['neutral-500']}>
        {title}
      </Typography>
      {typeof value === 'string' ? (
        <Typography variant="heading-large" className={styles.value} data-variant={variant}>
          {value}
        </Typography>
      ) : (
        value
      )}
      {description &&
        (typeof description === 'string' ? (
          <Typography variant="label-default" color={carterColors['neutral-500']}>
            {description}
          </Typography>
        ) : (
          description
        ))}
    </Card>
  );
};

export default WalletStatCard;
