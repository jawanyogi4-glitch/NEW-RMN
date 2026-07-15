import { Skeleton } from '@/lib/material-ui';
import styles from './offsite-fees-accordion-skeleton.module.scss';

const SKELETON_ROW_IDS = ['1', '2', '3', '4', '5'] as const;

type OffsiteFeesAccordionSkeletonListProps = {
  idPrefix: string;
};

const OffsiteFeesAccordionSkeletonList: React.FC<OffsiteFeesAccordionSkeletonListProps> = ({ idPrefix }) => (
  <>
    {SKELETON_ROW_IDS.map(id => (
      <div key={`${idPrefix}-${id}`} className={styles.row}>
        <div className={styles.title_container}>
          <Skeleton variant="circular" width={12} height={12} animation="wave" />
          <div className={styles.title_lines}>
            <Skeleton variant="rounded" width={120} height={18} animation="wave" />
            <Skeleton variant="rounded" width={180} height={14} animation="wave" />
          </div>
        </div>
      </div>
    ))}
  </>
);

export default OffsiteFeesAccordionSkeletonList;
