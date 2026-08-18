import React from 'react';
import { carterColors, Typography } from 'carter-dsl';
import { ClipboardCheckIcon, CloseIcon } from '@/lib/icons';
import styles from './duplicate-dialog-header.module.scss';

type TDuplicateDialogHeader = {
  ActionComponent?: React.ReactElement;
  title?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onIconClick?: () => void;
  onClose?: () => void;
  iconContainerClassName?: string;
};

const DuplicateDialogHeader: React.FC<TDuplicateDialogHeader> = props => {
  const {
    ActionComponent,
    title = 'Review & Update your New Campaign',
    subtitle = 'Your campaign will be duplicated. Adjust details before launch.',
    icon = <ClipboardCheckIcon color={carterColors['brand-600']} size={24} />,
    onIconClick,
    onClose,
    iconContainerClassName,
  } = props;
  const iconContainerClasses = [styles.icon_container, iconContainerClassName].filter(Boolean).join(' ');
  return (
    <div className={styles.container}>
      <div className={styles.info_container}>
        <button type="button" className={iconContainerClasses} onClick={onIconClick} data-clickable={!!onIconClick}>
          <div className={styles.icon_wrapper}>{icon}</div>
        </button>
        <div>
          <Typography variant="heading-medium" color={carterColors['text-primary']}>
            {title}
          </Typography>
          <Typography variant="label-default" color={carterColors['neutral-500']}>
            {subtitle}
          </Typography>
        </div>
      </div>

      <div className={styles.action_wrapper}>
        {ActionComponent ?? null}
        {onClose && (
          <button type="button" className={styles.close_button} onClick={onClose} aria-label="Close">
            <CloseIcon size={20} color={carterColors['text-secondary']} />
          </button>
        )}
      </div>
    </div>
  );
};

export default DuplicateDialogHeader;
