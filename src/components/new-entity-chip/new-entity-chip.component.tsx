import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import styles from './new-entity-chip.module.scss';

type TNewEntityChip = {
  label?: string;
  size?: 'small' | 'medium';
  className?: string;
  variant?: 'default' | 'green' | 'blue';
};

const NewEntityChip: React.FC<TNewEntityChip> = ({
  label = 'New',
  size = 'small',
  className = '',
  variant = 'default',
}) => {
  const getTextColor = () => {
    switch (variant) {
      case 'green':
        return carterColors['white'];
      case 'blue':
        return carterColors['white'];
      case 'default':
      default:
        return carterColors['white'];
    }
  };
  return (
    <div className={`${styles.chip} ${styles[size]} ${styles[variant]} ${className}`}>
      <Typography variant={size === 'small' ? 'caption-semibold' : 'body-semibold'} color={getTextColor()}>
        {label}
      </Typography>
    </div>
  );
};

export default NewEntityChip;
