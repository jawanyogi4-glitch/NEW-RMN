import { DailyMetric, PeriodMetrics, YieldNetworkPerformanceResponse } from 'types';
import { numericHelper } from '@/common/helpers';
import { DATE_FORMAT } from '@/common/constants';
import DateTimeParser from '@/lib/date-time-parser';
import { CustomizedLabelProps, YieldDashboardOverview, YieldDashboardOverviewList } from './yield.interface';

export const YIELD_OVERVIEW_KEYS: YieldDashboardOverview[] = [
  'totalRequests',
  'fillRate',
  'totalImpressions',
  'bidsWon',
  'totalClicks',
  'eCPC',
  'totalResponses',
  'ctr',
  'overallAdSpend',
  'renderRate',
  'eCPM',
];

export const getYieldOverviewTitle = (key: YieldDashboardOverview): string => {
  switch (key) {
    case 'totalRequests':
      return 'Bid Requests';
    case 'totalResponses':
      return 'Bid Requests Received';
    case 'fillRate':
      return 'Fill Rate';
    case 'ctr':
      return 'CTR';
    case 'totalImpressions':
      return 'Impressions';
    case 'overallAdSpend':
      return 'Ad Spend';
    case 'totalClicks':
      return 'Clicks';
    case 'bidsWon':
      return 'Bids Won';
    case 'renderRate':
      return 'Render Rate';
    case 'eCPC':
      return 'eCPC';
    case 'eCPM':
      return 'eCPM';
    default:
      return '';
  }
};

const getYieldOverviewMetric = (
  summary: YieldNetworkPerformanceResponse | undefined,
  key: YieldDashboardOverview,
): PeriodMetrics | null | undefined => summary?.[key];

export const getYieldMetricNumericConfig = (key: YieldDashboardOverview) => {
  switch (key) {
    case 'totalRequests':
    case 'totalResponses':
    case 'bidsWon':
      return { trimTo: 5 };
    case 'fillRate':
    case 'ctr':
    case 'renderRate':
      return { append: '%', appendPosition: 'end' as const, trimTo: 5 };
    case 'overallAdSpend':
      return { append: '$', trimTo: 5 };
    case 'eCPC':
    case 'eCPM':
      return { append: '$', appendPosition: 'end' as const };
    case 'totalImpressions':
    case 'totalClicks':
    default:
      return {};
  }
};

export const formatYieldMetricValue = (key: YieldDashboardOverview, value: number | string) => {
  return numericHelper(value, getYieldMetricNumericConfig(key));
};

export const getYieldOverviewValue = (
  key: YieldDashboardOverview,
  summary?: YieldNetworkPerformanceResponse,
): string => {
  const metric = getYieldOverviewMetric(summary, key);
  return formatYieldMetricValue(key, metric?.currentTotalValue ?? '');
};

export const getYieldSummaryOverview = (summary?: YieldNetworkPerformanceResponse): YieldDashboardOverviewList[] =>
  YIELD_OVERVIEW_KEYS.map(key => {
    const metric = getYieldOverviewMetric(summary, key);

    return {
      key,
      title: getYieldOverviewTitle(key),
      value: getYieldOverviewValue(key, summary),
      growth: metric?.trend ?? 0,
      currentPeriodValues: (metric?.currentPeriodValues ?? []) as DailyMetric[],
      previousPeriodValues: (metric?.previousPeriodValues ?? []) as DailyMetric[],
    };
  });

export const getYieldPerformanceCards = (performance?: YieldNetworkPerformanceResponse) =>
  getYieldSummaryOverview(performance);

export const CustomizedAxisTick = (props: CustomizedLabelProps) => {
  const { x, y, payload } = props;
  return (
    <text x={x - 15} y={y + 4} dy={16} textAnchor="middle" fill="#666">
      {DateTimeParser(payload.value).format(DATE_FORMAT.MMM_DD)}
    </text>
  );
};
