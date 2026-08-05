import { Maybe, WalletSummaryDailyMetric, WalletSummaryMetrics, WalletSummaryResponse } from 'types';
import DateTimeParser, { DateTimeType } from '@/lib/date-time-parser';
import { DATE_FORMAT } from '@/common/constants';

type WalletOverviewKey = 'total_budget' | 'credit_budget' | 'io_budget' | 'allocated_budget' | 'ad_spent';

type TWalletOverviewArr = {
  key: WalletOverviewKey;
  item: {
    title: string;
    value: string;
    periodValues: WalletSummaryDailyMetric[];
    tooltip?: string;
  }[];
};

type OverviewMetricConfig = {
  title: string;
  metric?: Maybe<WalletSummaryMetrics>;
  tooltip?: string;
};

type OverviewSectionConfig = {
  key: WalletOverviewKey;
  items: OverviewMetricConfig[];
};

const formatCurrency = (value: number | string | undefined | null): string => {
  if (value == null || value === '' || value === '--') return '--';

  const numValue = typeof value === 'string' ? Number.parseFloat(value) : value;
  if (Number.isNaN(numValue)) return '--';

  return `$${new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numValue)}`;
};

const toOverviewItem = ({ title, metric, tooltip }: OverviewMetricConfig): TWalletOverviewArr['item'][number] => ({
  title,
  value: formatCurrency(metric?.currentTotalValue),
  periodValues: metric?.currentPeriodValues ?? [],
  ...(tooltip ? { tooltip } : {}),
});

export const getWalletSummaryOverview = (walletSummary?: Maybe<WalletSummaryResponse>): TWalletOverviewArr[] => {
  const sections: OverviewSectionConfig[] = [
    {
      key: 'total_budget',
      items: [
        { title: 'Total Budget Loaded', metric: walletSummary?.totalBudgetLoaded },
        { title: 'Available Budget', metric: walletSummary?.totalBudgetAvailable },
      ],
    },
    {
      key: 'credit_budget',
      items: [
        { title: 'Loaded Credit Card Budget', metric: walletSummary?.totalBudgetLoadedCreditCard },
        { title: 'Available Credit Card Budget', metric: walletSummary?.totalBudgetAvailableCreditCard },
      ],
    },
    {
      key: 'io_budget',
      items: [
        { title: 'Loaded IO Contract Budget', metric: walletSummary?.totalBudgetLoadedIOContract },
        { title: 'Available IO Contract Budget', metric: walletSummary?.totalBudgetAvailableIOContract },
      ],
    },
    {
      key: 'allocated_budget',
      items: [{ title: 'Total Allocated Budget', metric: walletSummary?.totalBudgetAllocated }],
    },
    {
      key: 'ad_spent',
      items: [
        {
          title: 'Overall Ad Spend',
          metric: walletSummary?.overallAdSpent,
          tooltip: 'Includes Overspend Numbers',
        },
      ],
    },
  ];

  return sections.map(({ key, items }) => ({
    key,
    item: items.map(toOverviewItem),
  }));
};

export const getWalletSummaryGraphData = (
  slot: { startDate: DateTimeType; endDate: DateTimeType },
  values: { key: 'available' | 'total'; value: WalletSummaryDailyMetric[] }[],
  getParsedDate: Function,
) => {
  const startDate = slot.startDate.clone();
  const endDate = slot.endDate.clone();
  const finalResult: any[] = [];
  const resMap: Map<string, WalletSummaryDailyMetric[]> = new Map();

  if (values) {
    values.forEach(entry => {
      resMap.set(entry.key, entry.value);
    });
  }

  const available = resMap.get('available');
  const total = resMap.get('total');

  while (startDate.isSameOrBefore(endDate)) {
    const someObj: {
      total: number | null;
      timestamp: string;
      available: number | null;
    } = { total: null, timestamp: getParsedDate(startDate), available: null };

    if (total?.length) {
      const totalStamp = total.find(
        item => DateTimeParser(item.timestamp).format(DATE_FORMAT.MMM_DD_YYYY) === someObj.timestamp,
      );
      if (totalStamp?.value) {
        someObj.total = Number(totalStamp.value);
      }
    }
    if (available?.length) {
      const availableStamp = available.find(
        item => DateTimeParser(item.timestamp).format(DATE_FORMAT.MMM_DD_YYYY) === someObj.timestamp,
      );
      if (availableStamp?.value) {
        someObj.available = Number(availableStamp.value);
      }
    }
    finalResult.push(someObj);
    startDate.add(1, 'day');
  }
  return finalResult;
};

export const getWalletSummaryYAxisDifference = (data: { total: number; available: number }[]) => {
  const combinedArray: number[] = [];

  data.forEach(item => {
    combinedArray.push(item.total, item.available);
  });

  combinedArray.filter(Boolean).sort((a, b) => a - b);

  const differences = [];
  for (let i = 1; i < combinedArray.length; i++) {
    differences.push(combinedArray[i] - combinedArray[i - 1]);
  }
  const dataMin = Math.min(...combinedArray);
  const dataMax = Math.max(...combinedArray);
  const difference = Math.max(...differences.filter(Boolean));
  const stepSize = Math.pow(10, Math.floor(Math.log10(difference))) || 0;
  const extraMinItem = Math.max(0, Math.floor(dataMin / stepSize) * stepSize - stepSize || 0);
  const extraMaxItem = Math.floor(dataMax / stepSize) * stepSize + stepSize || 1;
  return { extraMinItem, extraMaxItem };
};

export type { WalletOverviewKey, TWalletOverviewArr };
