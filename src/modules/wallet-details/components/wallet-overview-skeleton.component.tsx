import { Card } from 'carter-dsl';
import { Skeleton } from '@/lib/material-ui';
import styles from '../styles/wallet-overview.module.scss';

const WalletOverviewSkeleton = () => (
  <div className={styles.container}>
    <Card>
      <div className={styles.main_section}>
        {['status', 'type', 'advertiser', 'created-on', 'created-by'].map(key => (
          <div key={key} className={styles.field}>
            <Skeleton variant="rounded" width={72} height={14} animation="wave" />
            <div className={styles.field_value}>
              <Skeleton variant="rounded" width={100} height={18} animation="wave" />
            </div>
          </div>
        ))}
      </div>
    </Card>
    <div className={styles.stat_section}>
      {['budget', 'available', 'spend'].map(key => (
        <Card key={key}>
          <Skeleton variant="rounded" width={90} height={14} animation="wave" />
          <Skeleton variant="rounded" width={120} height={28} animation="wave" style={{ marginTop: 8 }} />
          <Skeleton variant="rounded" width={140} height={14} animation="wave" style={{ marginTop: 8 }} />
        </Card>
      ))}
    </div>
  </div>
);

export default WalletOverviewSkeleton;
