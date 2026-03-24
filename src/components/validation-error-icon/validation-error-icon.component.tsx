import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { RMNToolTip } from '@/components/tooltip';
import styles from './validation-error-icon.module.scss';

interface ValidationErrorIconProps {
  errors: string[];
  className?: string;
}

const ValidationErrorIcon: React.FC<ValidationErrorIconProps> = ({ errors, className }) => {
  if (!errors || errors.length === 0) {
    return null;
  }

  const errorListContent = (
    <div className={styles.error_list}>
      {errors.map((error, index) => (
        <Typography key={index} variant="caption-regular" color={carterColors['text-700']}>
          • {error}
        </Typography>
      ))}
    </div>
  );

  return (
    <RMNToolTip title={errorListContent} variant="warning" placement="top" arrow>
      <div className={`${styles.error_icon} ${className || ''}`}>
        <AlertTriangle size={16} color={carterColors['red-700']} />
      </div>
    </RMNToolTip>
  );
};

export default ValidationErrorIcon;
