import { Maybe, WalletSummaryDailyMetric, WalletSummaryResponse } from 'types';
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

const formatCurrency = (value: number | string | undefined | null): string => {
  if (!value || value === '--') return '--';

  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(numValue);
};

export const getWalletSummaryOverview = (walletSummary?: Maybe<WalletSummaryResponse>) => {
  const overview: TWalletOverviewArr[] = [];

  overview.push({
    key: 'total_budget',
    item: [
      {
        title: 'Total Budget Loaded',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetLoaded?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetLoaded?.currentPeriodValues ?? [],
      },
      {
        title: 'Available Budget',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetAvailable?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetAvailable?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'credit_budget',
    item: [
      {
        title: 'Loaded Credit Card Budget',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetLoadedCreditCard?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetLoadedCreditCard?.currentPeriodValues ?? [],
      },
      {
        title: 'Available Credit Card Budget',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetAvailableCreditCard?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetAvailableCreditCard?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'io_budget',
    item: [
      {
        title: 'Loaded IO Contract Budget',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetLoadedIOContract?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetLoadedIOContract?.currentPeriodValues ?? [],
      },
      {
        title: 'Available IO Contract Budget',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetAvailableIOContract?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetAvailableIOContract?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'allocated_budget',
    item: [
      {
        title: 'Total Allocated Budget',
        value: `$ ${formatCurrency(walletSummary?.totalBudgetAllocated?.currentTotalValue)}`,
        periodValues: walletSummary?.totalBudgetAllocated?.currentPeriodValues ?? [],
      },
    ],
  });
  overview.push({
    key: 'ad_spent',
    item: [
      {
        title: 'Overall Ad Spend',
        value: `$ ${formatCurrency(walletSummary?.overallAdSpent?.currentTotalValue)}`,
        periodValues: walletSummary?.overallAdSpent?.currentPeriodValues ?? [],
        tooltip: 'Includes Overspend Numbers',
      },
    ],
  });

  return overview;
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
