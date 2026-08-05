import { Skeleton } from '@/lib/material-ui';
import styles from '../balance-and-limit.module.scss';

const BalanceAndLimitSkeleton = () => (
  <div className={styles.skeleton_container}>
    <div className={styles.skeleton_column}>
      <div className={styles.skeleton_card}>
        <Skeleton variant="rounded" width={140} height={24} animation="wave" />
        {['wallet-type', 'card-number'].map(key => (
          <div key={key} className={styles.skeleton_row}>
            <Skeleton variant="rounded" width={90} height={16} animation="wave" />
            <Skeleton variant="rounded" width={110} height={20} animation="wave" />
          </div>
        ))}
      </div>
      <div className={styles.skeleton_card}>
        {['row-1', 'row-2', 'row-3', 'row-4', 'row-5', 'row-6', 'row-7'].map(key => (
          <div key={key} className={styles.skeleton_row}>
            <Skeleton variant="rounded" width="60%" height={16} animation="wave" />
            <Skeleton variant="rounded" width={80} height={16} animation="wave" />
          </div>
        ))}
        <Skeleton variant="rounded" width="100%" height={48} animation="wave" />
      </div>
    </div>
    <div className={`${styles.skeleton_card} ${styles.skeleton_column}`}>
      <Skeleton variant="rounded" width={220} height={24} animation="wave" />
      {['channel-1', 'channel-2', 'channel-3', 'channel-4', 'channel-5', 'channel-6'].map(key => (
        <div key={key} className={styles.skeleton_channel}>
          <div className={styles.skeleton_row}>
            <Skeleton variant="rounded" width={120} height={18} animation="wave" />
            <Skeleton variant="rounded" width={140} height={18} animation="wave" />
          </div>
          <Skeleton variant="rounded" width="100%" height={6} animation="wave" />
        </div>
      ))}
      <Skeleton variant="rounded" width="100%" height={48} animation="wave" />
    </div>
  </div>
);

export default BalanceAndLimitSkeleton;
