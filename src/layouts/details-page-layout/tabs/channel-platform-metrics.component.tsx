import React from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import styles from '../styles/performance-tab-common.module.scss';
export interface PlatformMetric {
  label: string;
  value: React.ReactNode;
}

interface Props {
  metrics: PlatformMetric[];
}

const ChannelPlatformMetricsComponent = ({ metrics }: Props) => {
  return (
    <div className={styles.expand_wrapper}>
      <Typography variant="caption-semibold" color={carterColors['text-700']}>
        PLATFORM-SPECIFIC METRICS:
      </Typography>

      <div className={styles.expand_card_wrapper}>
        {metrics.length > 0 ? (
          metrics.map((metric, i) => (
            <div key={i} className={styles.expand_card_container}>
              <Typography variant="h3-medium" color={carterColors['brand-500']}>
                {metric.value}
              </Typography>
              <Typography variant="caption-regular" color={carterColors['text-500']}>
                {metric.label}
              </Typography>
            </div>
          ))
        ) : (
          <div className={styles.no_expand_data}>
            <Typography>No Data Found</Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChannelPlatformMetricsComponent;
