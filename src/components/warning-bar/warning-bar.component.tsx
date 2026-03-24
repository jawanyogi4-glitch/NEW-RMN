import { Typography } from 'shyftlabs-dsl';
import { CloseIcon } from '@/lib/icons';
import styles from './warning-bar.module.scss';

export interface IWarningBar {
  label?: React.ReactNode;
  containerClass?: string;
  onCloseClick?: () => void;
  ActionIcon?: React.ElementType;
  variant?: 'warning' | 'info' | 'error';
}

const WarningBar: React.FC<IWarningBar> = props => {
  const { label, variant = 'warning', containerClass = '', ActionIcon = CloseIcon, onCloseClick } = props;
  return (
    <div data-variant={variant} className={`${styles.container} ${containerClass}`}>
      <Typography>{label}</Typography>
      {onCloseClick && <ActionIcon size={16} onClick={onCloseClick} />}
    </div>
  );
};

export default WarningBar;
