import { capitalize } from 'lodash';
import { useState, useEffect } from 'react';
import { PerformanceCardMultiple, CarterLineChart } from 'shyftlabs-dsl';
import { Maybe, YieldNetworkPerformanceResponse } from 'types';
import { numericHelper } from '@/common/helpers';
import useDateParser from '@/common/hooks/data-parser.hook';
import { DateTimeType } from '@/lib/date-time-parser';
import { Skeleton } from '@/lib/material-ui';
import { walletChartLines } from '@/modules/wallet/common/wallet.common';
import { getWalletSummaryYAxisDifference } from '@/modules/wallet/helpers/wallet-summary.helper';
import { getYieldSummaryGraphData, getYieldSummaryOverview } from '../../yield-helpers/yield-helpers.helper';
import { YieldDashboardOverviewList } from '../../yield-helpers/yield.interface';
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

  const firstItem = activeChip?.item?.[0]?.title;
  const secondItem = activeChip?.item?.[1]?.title;

  const graphData = getYieldSummaryGraphData(
    selectedDate,
    [
      { key: 'total', value: activeChip?.item[0]?.periodValues ?? [] },
      { key: 'available', value: activeChip?.item[1]?.periodValues ?? [] },
    ],
    getParsedDate,
  );

  const yAxisRange = getWalletSummaryYAxisDifference(graphData);

  return (
    <div className={styles.container}>
      <PerformanceCardMultiple
        onItemClick={(key: string) => handleOverviewClick(key as any)}
        data={yieldOverview}
        isLoading={isLoading}
        activeKey={activeItem}
      />
      <div className={styles.graph_title_container}>
        <span className={styles.graph_title}>Performance Overview</span>
        <div className={styles.graph_legend}>
          <span>{firstItem}</span>
          {!!secondItem && <span data-previous>{secondItem}</span>}
        </div>
      </div>
      {isLoading ? (
        <Skeleton sx={{ transform: 'unset' }} height={273} />
      ) : (
        <div className={styles.graph_container}>
          <CarterLineChart
            data={graphData}
            lines={walletChartLines}
            height={273}
            tooltipFormatter={(value, _name, props) => [value, capitalize(props.dataKey)]}
            numericHelper={numericHelper}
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
