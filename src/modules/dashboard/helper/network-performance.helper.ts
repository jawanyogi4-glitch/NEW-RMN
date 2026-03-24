import { CampaignPerformanceResponse, Maybe, NetworkPerformanceResponse } from 'types';
import { carterColors } from 'shyftlabs-dsl';
import { numericHelper } from '@/common/helpers';
import { LineChartDataPlotter } from '@/common/plotter-helper';
import { DateTimeType } from '@/lib/date-time-parser';

enum PerformanceTitle {
  adRevenue = 'Ad Revenue',
  overallAdSpend = 'Overall Ad Spend',
  totalImpressions = 'Impressions',
  totalClicks = 'Clicks',
  ctr = 'Click-through Rate (CTR)',
  soldUnits = 'Sold Units',
}

const PerformanceChartLines = [
  {
    dataKey: 'cv',
    color: carterColors['light-blue'],
  },
  {
    dataKey: 'pv',
    color: carterColors['orange-700'],
  },
];

const getPerformanceCards = (
  performance?: Maybe<CampaignPerformanceResponse> | Maybe<NetworkPerformanceResponse>,
  config: Partial<{ isCampaignPerformance: boolean; isLoading: boolean }> = {
    isCampaignPerformance: false,
    isLoading: false,
  },
) => {
  const { isCampaignPerformance, isLoading } = config;
  const cards: { key: keyof typeof PerformanceTitle; title: string; value: string; growthPercentage: number }[] = [];

  if (isLoading) {
    return new Array(isCampaignPerformance ? 5 : 6)
      .fill('skeleton')
      .map((item, index) => ({ key: `${item}_${index}` as any, title: item }));
  }

  cards.push({
    key: 'overallAdSpend',
    title: PerformanceTitle.overallAdSpend,
    value: numericHelper(performance?.overallAdSpend?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: '0',
    }),
    growthPercentage: performance?.overallAdSpend?.trend ?? 0,
  });

  cards.push({
    key: 'adRevenue',
    title: PerformanceTitle.adRevenue,
    value: numericHelper(performance?.adRevenue?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: '0',
    }),
    growthPercentage: performance?.adRevenue?.trend ?? 0,
  });

  cards.push({
    key: 'totalImpressions',
    title: PerformanceTitle.totalImpressions,
    value: numericHelper(performance?.totalImpressions?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalImpressions?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.totalImpressions?.trend ?? 0,
  });

  cards.push({
    key: 'totalClicks',
    title: PerformanceTitle.totalClicks,
    value: numericHelper(performance?.totalClicks?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalClicks?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.totalClicks?.trend ?? 0,
  });

  cards.push({
    key: 'ctr',
    title: PerformanceTitle.ctr,
    value: numericHelper(performance?.ctr?.currentTotalValue ?? '', {
      append: '%',
      appendPosition: 'end',
      defaultValue: `${performance?.ctr?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: performance?.ctr?.trend ?? 0,
  });

  if (!isCampaignPerformance) {
    cards.push({
      key: 'soldUnits',
      title: PerformanceTitle.soldUnits,
      value: numericHelper((performance as NetworkPerformanceResponse)?.soldUnits?.currentTotalValue ?? '', {
        defaultValue: `${(performance as NetworkPerformanceResponse)?.soldUnits?.currentTotalValue ?? ''}`,
      }),
      growthPercentage: (performance as NetworkPerformanceResponse)?.soldUnits?.trend ?? 0,
    });
  }
  return cards;
};

type TPerformanceChartConfig = {
  activeFilter: string;
  date: { startDate: string | DateTimeType; endDate: string | DateTimeType };
  getParsedDate?: Function;
};

const getPerformanceChart = (
  performance?: Maybe<CampaignPerformanceResponse> | Maybe<NetworkPerformanceResponse>,
  config?: TPerformanceChartConfig,
) => {
  const { activeFilter, date, getParsedDate } = config as TPerformanceChartConfig;
  if (performance) {
    const activeData = (performance as any)[activeFilter];
    const plottedData = LineChartDataPlotter(
      date,
      [
        {
          key: 'cv',
          value: activeData?.currentPeriodValues ?? [],
        },
        {
          key: 'pv',
          value: activeData?.previousPeriodValues ?? [],
        },
      ],
      getParsedDate,
    );
    return plottedData;
  }
  return [];
};

export const getYAxisDifference = (data: { cv: number; pv: number }[]) => {
  const combinedArray: number[] = [];

  data.forEach(item => {
    combinedArray.push(item.cv, item.pv);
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

export const NetworkPerformanceHelper = {
  PerformanceTitle,
  PerformanceChartLines,
  getPerformanceCards,
  getPerformanceChart,
  getYAxisDifference,
};
