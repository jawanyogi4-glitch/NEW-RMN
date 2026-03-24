import { carterColors } from 'shyftlabs-dsl';
import { Typography } from 'shyftlabs-dsl';
import { Skeleton } from '@/lib/material-ui';
import FieldItem from '@/components/field-item/field-item.component';
import { numericHelper } from '@/common/helpers';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import styles from '../styles/social-campaign-details.module.scss';

interface IPerformanceSection {
  performanceItems: {
    label: string;
    value: number;
    options?: {
      append?: string;
      appendPosition?: any;
      trimTo?: number;
      defaultValue?: string;
    };
    showTooltip?: boolean;
    tooltip?: string;
  }[];
  performanceLoading: boolean;
}

const PerformanceSection: React.FC<IPerformanceSection> = ({ performanceItems, performanceLoading }) => (
  <div className={styles.performance_section}>
    <Typography variant="body-large-semibold" color={carterColors['text-900']}>
      Performance
    </Typography>

    <div className={styles.performance_items}>
      {performanceItems.map((item, index) => (
        <FieldItem
          key={index}
          label={
            performanceLoading
              ? ((<Skeleton variant="text" width={100} height={26} />) as unknown as string)
              : item.label
          }
          className={styles.performance_item}
          tooltip={item.tooltip}
          value={
            performanceLoading ? (
              <Skeleton variant="rectangular" height={26} width={140} />
            ) : item.showTooltip ? (
              <NumericHelper value={numericHelper(item.value, item.options)} showTooltip />
            ) : (
              numericHelper(item.value, item.options)
            )
          }
        />
      ))}
    </div>
  </div>
);

export default PerformanceSection;
