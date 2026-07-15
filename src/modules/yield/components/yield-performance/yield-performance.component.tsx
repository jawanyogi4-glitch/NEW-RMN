import { useState, useEffect } from 'react';
import { carterColors, CarterLineChart, Typography } from 'shyftlabs-dsl';
import { Maybe, YieldNetworkPerformanceResponse } from 'types';
import { numericHelper } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DateTimeType } from '@/lib/date-time-parser';
import { Skeleton } from '@/lib/material-ui';
import { CircleArrowRight } from '@/lib/icons';
import {
  getYieldChartLines,
  getYieldSummaryGraphData,
  getYieldSummaryYAxisDifference,
  YIELD_CHART_TOOLTIP_LABELS,
} from '../../yield-helpers/yield-helpers.helper';
import {
  formatYieldMetricValue,
  getYieldMetricNumericConfig,
  getYieldSummaryOverview,
} from '../../yield-helpers/yield-overview.helper';
import { YieldDashboardOverview, YieldDashboardOverviewList } from '../../yield-helpers/yield.interface';
import styles from './yield-performance.module.scss';

export type YieldPerformance = {
  params: {
    isLoading: boolean;
    activeItem: any;
    handleOverviewClick: (type: any) => void;
    performanceData?: Maybe<YieldNetworkPerformanceResponse>;
    selectedDate: {
      startDate: DateTimeType;
      endDate: DateTimeType;
    };
  };
};

const YieldPerformance = (props: YieldPerformance) => {
  const { isLoading, activeItem, handleOverviewClick, selectedDate, performanceData } = props.params;

  const { getParsedDate } = useDateParser();

  const [yieldOverview, setYieldOverview] = useState<YieldDashboardOverviewList[]>([]);

  useEffect(() => {
    if (performanceData) {
      const overview = getYieldSummaryOverview(performanceData);
      setYieldOverview(overview);
    }
  }, [performanceData]);

  const activeChip = yieldOverview.find(item => item.key === activeItem);

  const graphData = getYieldSummaryGraphData(
    selectedDate,
    [
      { key: 'currentPeriod', value: activeChip?.currentPeriodValues ?? [] },
      { key: 'previousPeriod', value: activeChip?.previousPeriodValues ?? [] },
    ],
    getParsedDate,
  );

  const yAxisRange = getYieldSummaryYAxisDifference(graphData);
  const metricNumericHelper = (value: number | string) =>
    numericHelper(value, getYieldMetricNumericConfig(activeItem as YieldDashboardOverview));

  return (
    <div className={styles.container}>
      <div className={styles.performance_cards_container}>
        {yieldOverview.map(item => {
          const growthMode = item.growth > 0 ? 'positive' : item.growth < 0 ? 'negative' : '';
          return (
            <button
              type="button"
              key={item.key}
              className={styles.performance_card}
              data-active={item.key === activeItem}
              onClick={() => handleOverviewClick(item.key)}
            >
              <div>
                <Typography variant="caption-medium" color={carterColors['text-600']}>
                  {item.title}
                </Typography>
                <Typography variant="body-large-semibold" color={carterColors['text-800']}>
                  {item.value}
                </Typography>
              </div>
              <div className={styles.growth_container} data-mode={growthMode}>
                <Typography variant="caption-semibold" color={carterColors['text-800']}>
                  {item.growth}%
                </Typography>
                <div className={styles.growth_icon_container}>
                  <CircleArrowRight size={14} />
                </div>
              </div>
            </button>
          );
        })}
      </div>
      <div className={styles.graph_title_container}>
        <span className={styles.graph_title}>Performance Overview</span>
        <div className={styles.graph_legend}>
          <span>{'Current Period'}</span>
          <span data-previous>{'Previous Period'}</span>
        </div>
      </div>
      {isLoading ? (
        <Skeleton sx={{ transform: 'unset' }} height={273} />
      ) : (
        <div className={styles.graph_container}>
          <CarterLineChart
            data={graphData}
            lines={getYieldChartLines}
            height={273}
            tooltipFormatter={(value, _name, props) => [
              formatYieldMetricValue(activeItem as YieldDashboardOverview, value),
              YIELD_CHART_TOOLTIP_LABELS[props.dataKey] ?? props.dataKey,
            ]}
            numericHelper={metricNumericHelper}
            gridVertical={false}
            gridDashArray="0"
            yAxisDomain={[yAxisRange.extraMinItem, yAxisRange.extraMaxItem]}
          />
        </div>
      )}
    </div>
  );
};

export default YieldPerformance;
