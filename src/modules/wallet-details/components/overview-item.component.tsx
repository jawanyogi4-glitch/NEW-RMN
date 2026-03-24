import { PropsWithChildren } from 'react';
import { RMNToolTip } from '@/components/tooltip';
import { InfoIcon } from '@/lib/icons';
import styles from '../styles/overview-item.module.scss';

type TOverviewItem = {
  label: string;
  value?: string;
  className?: string;
  toolTip?: string;
  testId?: string;
};

const OverviewItem: React.FC<PropsWithChildren<TOverviewItem>> = props => {
  const { toolTip, label, value = '', className = '', children = null, testId = '' } = props;
  return (
    <div className={`${styles.container} ${className}`} data-testid={testId}>
      <p className={styles.label}>
        {label}
        {!!toolTip && (
          <RMNToolTip title={toolTip}>
            <InfoIcon size={16} />
          </RMNToolTip>
        )}
      </p>

      {value ? <p className={styles.value}>{value}</p> : children}
    </div>
  );
};

export default OverviewItem;
