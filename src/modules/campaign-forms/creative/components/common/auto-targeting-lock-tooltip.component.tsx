import { Tooltip } from 'shyftlabs-dsl';
import { LockIcon } from '@/lib/icons';
import styles from '../../styles/common/auto-targeting-lock-tooltip.module.scss';

interface IAutoTargetingLockTooltip {
  showTooltip?: boolean;
  title?: string;
  children: React.ReactElement;
}
const AutoTargetingLockTooltip: React.FC<IAutoTargetingLockTooltip> = props => {
  const { children, showTooltip, title = 'Auto-Targeting is enabled for this creative' } = props;
  return (
    <Tooltip
      slotProps={{
        tooltip: {
          style: {
            maxWidth: 'fit-content',
          },
        },
      }}
      title={
        showTooltip ? (
          <div className={styles.container}>
            <LockIcon />
            {title}
          </div>
        ) : undefined
      }
    >
      {children}
    </Tooltip>
  );
};

export default AutoTargetingLockTooltip;
