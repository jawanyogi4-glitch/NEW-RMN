import React, { useMemo } from 'react';
import { Typography, carterColors } from 'shyftlabs-dsl';
import { AdItemTargetingPerformanceOverviewResponse } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { colors } from '@/lib/material-ui/theme';
import styles from './targeting-performance-overview.module.scss';

interface TargetingPerformanceOverviewProps {
  data?: AdItemTargetingPerformanceOverviewResponse;
  type?: 'keywords' | 'categories' | 'ad-tag';
}

const TargetingPerformanceOverview: React.FC<TargetingPerformanceOverviewProps> = ({ data, type }) => {
  const { totalCount, overviewBar } = useMemo(() => {
    const adItemCount = data?.adItemTargetingDimensionCount ?? 0;
    const creativeCount = data?.creativeTargetingDimensionCount ?? 0;
    const totalCount = Number(adItemCount) + Number(creativeCount);
    const overviewBar = [];
    if (totalCount > 0) {
      const hasMultipleData = Number(adItemCount) > 0 && Number(creativeCount) > 0;
      if (adItemCount > 0) {
        overviewBar.push({
          color: colors.carterBlue500,
          barStyle: {
            width: `${(adItemCount * 100) / totalCount}%`,
          },
          legend: {
            title: `${hasMultipleData ? adItemCount : ''} Ad Item`,
          },
        });
      }
      if (creativeCount > 0) {
        overviewBar.push({
          color: carterColors['green-500'],
          barStyle: {
            width: `${(creativeCount * 100) / totalCount}%`,
          },
          legend: {
            title: `${hasMultipleData ? creativeCount : ''} Creative`,
          },
        });
      }
    }
    return {
      adItemCount,
      creativeCount,
      totalCount,
      overviewBar,
    };
  }, [data]);

  const totalLabel = useMemo(() => {
    if (type === 'keywords') {
      return 'Total Keywords';
    }
    if (type === 'categories') {
      return 'Total Categories';
    }
    if (type === 'ad-tag') {
      return 'Total Ad Tags';
    }
  }, [type]);

  return (
    <div className={styles.overview_container}>
      <div className={styles.header}>
        <Typography variant="body-bold" color={carterColors['text-900']}>
          Overview
        </Typography>
      </div>

      <div className={styles.metrics_container}>
        <div>
          <div className={styles.metrics_row}>
            <div className={styles.metric_card}>
              <Typography variant="caption-semibold" color={carterColors['text-500']}>
                {totalLabel}
              </Typography>
              <Typography variant="display-semibold" color={carterColors['text-900']}>
                {totalCount}
              </Typography>
            </div>
          </div>
          {totalCount > 0 && (
            <div className={styles.count_bar_container}>
              <div className={styles.bar_wrapper}>
                {overviewBar.map(item => (
                  <div
                    key={item.legend.title}
                    className={styles.bar}
                    style={{ ...item.barStyle, backgroundColor: item.color }}
                  />
                ))}
              </div>
              <div className={styles.legends_container}>
                {overviewBar.map(item => (
                  <div className={styles.legend} key={item.legend.title}>
                    <div className={styles.icon} style={{ backgroundColor: item.color }} />
                    <Typography variant="body-medium" color={carterColors['text-500']}>
                      {item.legend.title}
                    </Typography>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={styles.divider} />

        <div className={styles.metrics_row}>
          <div className={styles.metric_card}>
            <Typography variant="caption-semibold" color={carterColors['text-500']}>
              ROAS
            </Typography>
            <NumericHelper
              fallback="--"
              value={data?.roas}
              mode="none"
              showTooltip
              className={styles.value}
              config={{
                trimTo: 5,
              }}
            />
          </div>

          <div className={styles.vertical_divider} />

          <div className={styles.metric_card}>
            <Typography variant="caption-semibold" color={carterColors['text-500']}>
              Total impressions
            </Typography>
            <NumericHelper
              fallback="--"
              value={data?.totalImpressions}
              mode="none"
              showTooltip
              className={styles.value}
              config={{
                trimTo: 5,
              }}
            />
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.metrics_row}>
          <div className={styles.metric_card}>
            <Typography variant="caption-semibold" color={carterColors['text-500']}>
              Average CTR
            </Typography>
            <NumericHelper
              fallback="--"
              value={data?.avgCtr}
              mode="percentage"
              className={styles.value}
              showTooltip
              config={{
                trimTo: 5,
              }}
            />
          </div>

          <div className={styles.vertical_divider} />

          <div className={styles.metric_card}>
            <Typography variant="caption-semibold" color={carterColors['text-500']}>
              Clicks
            </Typography>
            <NumericHelper
              fallback="--"
              value={data?.totalClicks}
              mode="none"
              className={styles.value}
              showTooltip
              config={{
                trimTo: 5,
              }}
            />
          </div>
        </div>

        <div className={styles.divider} />

        <div className={styles.metrics_row}>
          <div className={styles.metric_card}>
            <Typography variant="caption-semibold" color={carterColors['text-500']}>
              Ad Revenue
            </Typography>
            <NumericHelper
              fallback="--"
              value={data?.adRevenue}
              mode="currency"
              className={styles.value}
              showTooltip
              config={{
                trimTo: 5,
              }}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

export default TargetingPerformanceOverview;
