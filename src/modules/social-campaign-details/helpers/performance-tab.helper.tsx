import { carterColors } from 'shyftlabs-dsl';
import { numericHelper } from '@/common/helpers';

enum PerformanceTitle {
  totalImpressions = 'Impressions',
  totalClicks = 'Clicks',
  overallAdSpend = 'Spend',
  adRevenue = 'Revenue',
  roas = 'ROAS',
  ctr = 'CTR',
  cpm = 'CPM',
  cpc = 'CPC',
}

enum ConversionMetricTitle {
  purchaseRoas = 'Purchase ROAS',
  addCart = 'Add to Cart',
  checkout = 'Initiated Checkout',
  views = 'Content Views',
  lead = 'Lead Generation',
}

enum EngagementMetricTitle {
  videoView = 'Video Views',
  avgWatchTime = 'Average Watch Time',
  shares = 'Shares',
  comments = 'Comments',
  reactions = 'Reactions',
  saves = 'Saves',
  swipe = 'Swipe Ups',
}

const getPerformanceCards = (
  performance?: any,
  config: Partial<{ isLoading: boolean }> = {
    isLoading: false,
  },
) => {
  const { isLoading } = config;
  const cards: {
    key: keyof typeof PerformanceTitle;
    title: string;
    value: string;
    mode: 'currency' | 'percentage' | 'none';
    originalValue: string;
    growthPercentage: number;
  }[] = [];
  if (isLoading) {
    return new Array(Object.keys(PerformanceTitle).length).fill('skeleton').map((item, index) => ({
      key: `${item}_${index}` as any,
      title: item,
      value: '',
      growthPercentage: 0,
      originalValue: '',
      mode: 'none',
    }));
  }

  cards.push({
    key: 'totalImpressions',
    title: PerformanceTitle.totalImpressions,
    value: numericHelper(performance?.totalImpressions?.currentTotalValue ?? '', {
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.totalImpressions?.currentTotalValue ?? '',
    mode: 'none',
    growthPercentage: performance?.totalImpressions?.trend ?? 0,
  });

  cards.push({
    key: 'totalClicks',
    title: PerformanceTitle.totalClicks,
    value: numericHelper(performance?.totalClicks?.currentTotalValue ?? '', {
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.totalClicks?.currentTotalValue ?? '',
    mode: 'none',
    growthPercentage: performance?.totalClicks?.trend ?? 0,
  });

  cards.push({
    key: 'overallAdSpend',
    title: PerformanceTitle.overallAdSpend,
    value: numericHelper(performance?.overallAdSpend?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.overallAdSpend?.currentTotalValue ?? '',
    mode: 'currency',
    growthPercentage: performance?.overallAdSpend?.trend ?? 0,
  });
  cards.push({
    key: 'adRevenue',
    title: PerformanceTitle.adRevenue,
    value: numericHelper(performance?.adRevenue?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.adRevenue?.currentTotalValue ?? '',
    mode: 'currency',
    growthPercentage: performance?.adRevenue?.trend ?? 0,
  });

  cards.push({
    key: 'roas',
    title: PerformanceTitle.roas,
    value: numericHelper(performance?.roas?.currentTotalValue ?? '', {
      append: '%',
      appendPosition: 'end',
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.roas?.currentTotalValue ?? '',
    mode: 'percentage',
    growthPercentage: performance?.roas?.trend ?? 0,
  });

  cards.push({
    key: 'ctr',
    title: PerformanceTitle.ctr,
    value: numericHelper(performance?.ctr?.currentTotalValue ?? 0, {
      append: '%',
      appendPosition: 'end',
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.ctr?.currentTotalValue ?? '',
    mode: 'percentage',
    growthPercentage: performance?.ctr?.trend ?? 0,
  });

  cards.push({
    key: 'cpm',
    title: PerformanceTitle.cpm,
    value: numericHelper(performance?.cpm?.currentTotalValue ?? 0, {
      append: '$',
      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.cpm?.currentTotalValue ?? '',
    mode: 'currency',
    growthPercentage: performance?.cpm?.trend ?? 0,
  });
  cards.push({
    key: 'cpc',
    title: PerformanceTitle.cpc,
    value: numericHelper(performance?.cpc?.currentTotalValue ?? 0, {
      append: '$',

      defaultValue: '0',
      trimTo: 2,
    }),
    originalValue: performance?.cpc?.currentTotalValue ?? '',
    mode: 'currency',
    growthPercentage: performance?.cpc?.trend ?? 0,
  });

  return cards;
};

const getConversionMetricCards = (
  performance?: any,
  config: Partial<{ isLoading: boolean }> = {
    isLoading: false,
  },
) => {
  const { isLoading } = config;
  const cards: { key: keyof typeof ConversionMetricTitle; title: string; value: string; growthPercentage: number }[] =
    [];
  if (isLoading) {
    return new Array(Object.keys(ConversionMetricTitle).length)
      .fill('skeleton')
      .map((item, index) => ({ key: `${item}_${index}` as any, title: item }));
  }

  cards.push({
    key: 'purchaseRoas' as keyof typeof ConversionMetricTitle,
    title: ConversionMetricTitle.purchaseRoas,
    value: numericHelper((performance as any)?.purchaseRoas?.currentTotalValue ?? '', {
      defaultValue: `${(performance as any)?.purchaseRoas?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: (performance as any)?.purchaseRoas?.trend ?? 0,
  });

  cards.push({
    key: 'addCart' as keyof typeof ConversionMetricTitle,
    title: ConversionMetricTitle.addCart,
    value: numericHelper((performance as any)?.addCart?.currentTotalValue ?? '', {
      defaultValue: `${(performance as any)?.addCart?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: (performance as any)?.addCart?.trend ?? 0,
  });

  cards.push({
    key: 'checkout' as keyof typeof ConversionMetricTitle,
    title: ConversionMetricTitle.checkout,
    value: numericHelper((performance as any)?.checkout?.currentTotalValue ?? '', {
      append: '%',
      appendPosition: 'end',
      defaultValue: `${(performance as any)?.checkout?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: (performance as any)?.checkout?.trend ?? 0,
  });

  cards.push({
    key: 'views' as keyof typeof ConversionMetricTitle,
    title: ConversionMetricTitle.views,
    value: numericHelper((performance as any)?.views?.currentTotalValue ?? '', {
      defaultValue: '0',
    }),
    growthPercentage: (performance as any)?.views?.trend ?? 0,
  });

  cards.push({
    key: 'lead' as keyof typeof ConversionMetricTitle,
    title: ConversionMetricTitle.lead,
    value: numericHelper((performance as any)?.lead?.currentTotalValue ?? '', {
      defaultValue: '0',
    }),
    growthPercentage: (performance as any)?.lead?.trend ?? 0,
  });
  return cards;
};

const getEngagementMetricCards = (
  performance?: any,
  config: Partial<{ isLoading: boolean }> = {
    isLoading: false,
  },
) => {
  const { isLoading } = config;
  const cards: { key: keyof typeof EngagementMetricTitle; title: string; value: string; growthPercentage: number }[] =
    [];
  if (isLoading) {
    return new Array(Object.keys(EngagementMetricTitle).length)
      .fill('skeleton')
      .map((item, index) => ({ key: `${item}_${index}` as any, title: item }));
  }

  cards.push({
    key: 'videoView' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.videoView,
    value: numericHelper((performance as any)?.videoView?.currentTotalValue ?? '', {
      defaultValue: `${(performance as any)?.videoView?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: (performance as any)?.videoView?.trend ?? 0,
  });

  cards.push({
    key: 'avgWatchTime' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.avgWatchTime,
    value: numericHelper((performance as any)?.avgWatchTime?.currentTotalValue ?? '', {
      defaultValue: `${(performance as any)?.avgWatchTime?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: (performance as any)?.avgWatchTime?.trend ?? 0,
  });

  cards.push({
    key: 'shares' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.shares,
    value: numericHelper((performance as any)?.shares?.currentTotalValue ?? '', {
      append: '%',
      appendPosition: 'end',
      defaultValue: `${(performance as any)?.shares?.currentTotalValue ?? ''}`,
    }),
    growthPercentage: (performance as any)?.shares?.trend ?? 0,
  });

  cards.push({
    key: 'comments' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.comments,
    value: numericHelper((performance as any)?.comments?.currentTotalValue ?? '', {
      defaultValue: '0',
    }),
    growthPercentage: (performance as any)?.comments?.trend ?? 0,
  });

  cards.push({
    key: 'reactions' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.reactions,
    value: numericHelper((performance as any)?.reactions?.currentTotalValue ?? '', {
      defaultValue: '0',
    }),
    growthPercentage: (performance as any)?.reactions?.trend ?? 0,
  });
  cards.push({
    key: 'saves' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.saves,
    value: numericHelper((performance as any)?.saves?.currentTotalValue ?? '', {
      defaultValue: '0',
    }),
    growthPercentage: (performance as any)?.saves?.trend ?? 0,
  });
  cards.push({
    key: 'swipe' as keyof typeof EngagementMetricTitle,
    title: EngagementMetricTitle.swipe,
    value: numericHelper((performance as any)?.swipe?.currentTotalValue ?? '', {
      defaultValue: '0',
    }),
    growthPercentage: (performance as any)?.swipe?.trend ?? 0,
  });
  return cards;
};

const PerformanceChartLines = [
  {
    dataKey: 'cv',
    color: carterColors['light-blue'],
  },
];

export const PerformanceTabHelper = {
  getPerformanceCards,
  getConversionMetricCards,
  getEngagementMetricCards,
  PerformanceChartLines,
  PerformanceTitle,
};
