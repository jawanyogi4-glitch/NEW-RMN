import { Maybe } from 'types';
import { numericHelper } from '@/common/helpers';

enum CampaignPerformanceTitle {
  adRevenue = 'Ad Revenue',
  overallAdSpend = 'Overall Ad Spend',
  totalImpressions = 'Impressions',
  totalClicks = 'Clicks',
  ctr = 'Click-through Rate (CTR)',
  roas = 'Return on Ad Spend (ROAS)',
}

const getPerformanceCards = (
  performance?: Maybe<any> | Maybe<any>,
  // performance?: Maybe<CampaignPerformanceResponse> | Maybe<NetworkPerformanceResponse>,
  config: Partial<{ isCampaignPerformance: boolean; isLoading: boolean }> = {
    isCampaignPerformance: false,
    isLoading: false,
  },
) => {
  const { isCampaignPerformance, isLoading } = config;
  const cards: {
    key: keyof typeof CampaignPerformanceTitle;
    title: string;
    value: string;
    growthPercentage: number;
  }[] = [];

  if (isLoading) {
    return new Array(isCampaignPerformance ? 5 : 6)
      .fill('skeleton')
      .map((item, index) => ({ key: `${item}_${index}` as any, title: item }));
  }

  cards.push({
    key: 'overallAdSpend',
    title: CampaignPerformanceTitle.overallAdSpend,
    value: numericHelper(performance?.overallAdSpend?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: '0',
    }),
    growthPercentage: performance?.overallAdSpend?.trend ?? 0,
  });

  cards.push({
    key: 'adRevenue',
    title: CampaignPerformanceTitle.adRevenue,
    value: numericHelper(performance?.adRevenue?.currentTotalValue ?? '', {
      append: '$',
      defaultValue: '0',
    }),
    growthPercentage: performance?.adRevenue?.trend ?? 0,
  });

  cards.push({
    key: 'totalImpressions',
    title: CampaignPerformanceTitle.totalImpressions,
    value: numericHelper(performance?.totalImpressions?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalImpressions?.currentTotalValue ?? '0'}`,
    }),
    growthPercentage: performance?.totalImpressions?.trend ?? 0,
  });

  cards.push({
    key: 'totalClicks',
    title: CampaignPerformanceTitle.totalClicks,
    value: numericHelper(performance?.totalClicks?.currentTotalValue ?? '', {
      defaultValue: `${performance?.totalClicks?.currentTotalValue ?? '0'}`,
    }),
    growthPercentage: performance?.totalClicks?.trend ?? 0,
  });

  cards.push({
    key: 'ctr',
    title: CampaignPerformanceTitle.ctr,
    value: numericHelper(performance?.ctr?.currentTotalValue ?? '', {
      append: '%',
      appendPosition: 'end',
      defaultValue: `${performance?.ctr?.currentTotalValue ?? '0'}`,
    }),
    growthPercentage: performance?.ctr?.trend ?? 0,
  });
  cards.push({
    key: 'roas',
    title: CampaignPerformanceTitle.roas,
    value: numericHelper(performance?.roas?.currentTotalValue ?? '', {
      append: '%',
      appendPosition: 'end',
      defaultValue: `${performance?.roas?.currentTotalValue ?? '0'}`,
    }),
    growthPercentage: performance?.roas?.trend ?? 0,
  });

  return cards;
};

export const SocialCampaignPerformanceHelper = {
  CampaignPerformanceTitle,
  getPerformanceCards,
};
