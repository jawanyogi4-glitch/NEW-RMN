import type { FC, ReactNode } from 'react';
import { Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './warning-bar.module.scss';

export interface IWarningBar {
  label?: ReactNode;
  /** Optional icon or element shown before the label (e.g. info circle). */
  leadingIcon?: ReactNode;
  /** Tighter vertical padding and `min-height: 30px` for compact inline banners. */
  compact?: boolean;
  containerClass?: string;
  onCloseClick?: () => void;
  ActionIcon?: React.ElementType;
  variant?: 'warning' | 'info' | 'error';
}

const WarningBar: FC<IWarningBar> = props => {
  const {
    label,
    variant = 'warning',
    containerClass = '',
    leadingIcon,
    compact = false,
    ActionIcon = CloseIcon,
    onCloseClick,
  } = props;
  return (
    <div
      data-variant={variant}
      data-compact={compact ? 'true' : undefined}
      className={`${styles.container} ${containerClass}`.trim()}
    >
      {leadingIcon ? <div className={styles.leading}>{leadingIcon}</div> : null}
      <div className={styles.label}>
        <Typography>{label}</Typography>
      </div>
      {onCloseClick ? (
        <button type="button" className={styles.close_btn} onClick={onCloseClick} aria-label="Dismiss">
          <ActionIcon size={16} />
        </button>
      ) : null}
    </div>
  );
};

export default WarningBar;
