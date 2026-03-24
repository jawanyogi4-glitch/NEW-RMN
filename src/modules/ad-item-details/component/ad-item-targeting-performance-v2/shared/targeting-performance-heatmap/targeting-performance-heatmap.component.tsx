import React, { useMemo } from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import NoDataPlaceholder from '@/components/no-data-placeholder/no-data-placeholder.component';
import styles from './targeting-performance-heatmap.module.scss';

export interface TargetingPerformanceHeatmapData {
  name: string;
  value: number;
  percentage: string;
}
interface TargetingPerformanceHeatmapProps {
  data: Array<TargetingPerformanceHeatmapData>;
  type?: 'keywords' | 'categories' | 'ad-tag';
}

const capPercentage = (value: string): string => {
  const numericValue = parseFloat(value.replace('%', ''));

  if (isNaN(numericValue)) return '0%';

  return `${Math.min(numericValue, 100)}%`;
};

const TargetingPerformanceHeatmap: React.FC<TargetingPerformanceHeatmapProps> = ({ data, type }) => {
  const heatmapTitle = useMemo(() => {
    if (type === 'keywords') {
      return 'Top 10 Keywords by Share of Impressions';
    }
    if (type === 'categories') {
      return 'Top 10 Categories by Share of Impressions';
    }
    if (type === 'ad-tag') {
      return 'Top 10 Ad Tags by Share of Impressions';
    }
  }, [type]);

  return (
    <div className={styles.heatmap_container}>
      <div className={styles.header}>
        <Typography variant="body-bold" color={carterColors['text-900']}>
          {heatmapTitle}
        </Typography>
      </div>

      {data.length > 0 ? (
        <div className={styles.progress_container}>
          {data.map((item, index) => (
            <div key={index} className={styles.progress_wrapper}>
              <div className={styles.title_wrapper}>
                <Typography trimLength={27}>{item.name}</Typography>
              </div>
              <div className={styles.bar_wrapper}>
                <div className={styles.bar_container} style={{ width: capPercentage(item.percentage) }} />
              </div>
              <div className={styles.value_wrapper}>
                <Typography>{`${item.percentage}`}</Typography>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={styles.no_data_container}>
          <NoDataPlaceholder title="No Data Available" description="There is no data available." />
        </div>
      )}
    </div>
  );
};

export default TargetingPerformanceHeatmap;
