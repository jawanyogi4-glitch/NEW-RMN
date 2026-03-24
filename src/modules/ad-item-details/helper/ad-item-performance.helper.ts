import { AdItem, VideoPerformanceResponse } from 'types';
import { getPercentageDifference, numericHelper } from '@/common/helpers';

const videoGraphColors = {
  start: '#004E98',
  initiate: '#4895EF',
  first: '#F77F00',
  pre_mid: '#FFC285',
  mid: '#C32652',
  post_mid: '#FF8FAB',
  third: '#60A06B',
  near_end: '#A7C957',
  complete: '#9366B7',
};

const getCardData = (data?: Partial<VideoPerformanceResponse>, isAllSelected: boolean = false) => {
  const creativeView = isAllSelected ? data?.allCreativeView : data?.creativeView;
  const mute = isAllSelected ? data?.allMute : data?.mute;
  const unmute = isAllSelected ? data?.allUnmute : data?.unmute;
  const pause = isAllSelected ? data?.allPause : data?.pause;
  const resume = isAllSelected ? data?.allResume : data?.resume;
  const clicks = isAllSelected ? data?.allClick : data?.click;

  const performance = [
    {
      title: 'Creative View',
      value: creativeView ?? 0,
    },
    {
      title: 'Mute',
      value: mute ?? 0,
    },
    {
      title: 'Unmute',
      value: unmute ?? 0,
    },
    {
      title: 'Pause',
      value: pause ?? 0,
    },
    {
      title: 'Resume',
      value: resume ?? 0,
    },
    {
      title: 'Clicks',
      value: clicks ?? 0,
    },
  ];
  return performance;
};

const getGraphData = (data?: Partial<VideoPerformanceResponse>, isAllSelected: boolean = false) => {
  if (!data) {
    return [];
  }
  const start = Number(isAllSelected ? data.allStart : data.start);
  const firstQuartile = Number(isAllSelected ? data.allFirstQuartile : data.firstQuartile);
  const midPoint = Number(isAllSelected ? data.allMidpoint : data.midpoint);
  const thirdQuartile = Number(isAllSelected ? data.allThirdQuartile : data.thirdQuartile);
  const complete = Number(isAllSelected ? data.allComplete : data.complete);

  const graphData = [
    {
      name: 'Video Starts',
      count: start,
      color: videoGraphColors.start,
    },
    {
      name: '25% Completed',
      count: firstQuartile,
      color: videoGraphColors.first,
      difference: getPercentageDifference(start, firstQuartile),
    },
    {
      name: '50% Completed',
      count: midPoint,
      color: videoGraphColors.mid,
      difference: getPercentageDifference(firstQuartile, midPoint),
    },
    {
      name: '75% Completed',
      count: thirdQuartile,
      color: videoGraphColors.third,
      difference: getPercentageDifference(midPoint, thirdQuartile),
    },
    {
      name: '100% Completed',
      count: complete,
      color: videoGraphColors.complete,
      difference: getPercentageDifference(thirdQuartile, complete),
    },
  ];
  return graphData;
};

export const getVideoAdPerformanceData = ({
  data,
  isTotal,
}: {
  data?: Partial<VideoPerformanceResponse>;
  isTotal?: boolean;
}) => {
  const cards = getCardData(data, isTotal);
  const graphData = getGraphData(data, isTotal);
  const hasGraphData = graphData.some(item => Number(item?.count) > 0);
  return {
    videoMetrics: cards,
    videoChartData: graphData,
    hasGraphData,
  };
};

export const getOverallAdPerformanceData = ({ adItem }: { adItem?: AdItem }) => {
  let baseArray: Record<
    string,
    Partial<{
      title: string;
      value: string;
      trend: number;
      periodValue: Array<{ value: number; timestamp: string }>;
    }>
  > = {
    adRevenue: { title: 'Ad Revenue' },
    adSpent: { title: 'Overall Ad Spend' },
    impressions: { title: 'Impressions' },
    clicks: { title: 'Clicks' },
    ctr: { title: 'Click-through Rate(CTR)' },
    roas: { title: 'ROAS' },
  };

  if (adItem) {
    baseArray = {
      adRevenue: {
        ...baseArray.adRevenue,
        value: numericHelper(adItem.adRevenue ?? '', { append: '$', trimTo: 5, shorten: true }),
      },
      adSpent: {
        ...baseArray.adSpent,
        value: numericHelper(adItem.adSpent ?? '', { append: '$', trimTo: 5, shorten: true }),
      },
      impressions: {
        ...baseArray.impressions,
        value: numericHelper(adItem.impressions ?? '', { trimTo: 5, shorten: true }),
      },
      clicks: {
        ...baseArray.clicks,
        value: numericHelper(adItem.clicks ?? '', { trimTo: 5, shorten: true }),
      },
      ctr: {
        ...baseArray.ctr,
        value: numericHelper(adItem.ctr ?? '', { append: '%', appendPosition: 'end', trimTo: 5, shorten: true }),
      },
      roas: {
        ...baseArray.roas,
        value: numericHelper(adItem.roas ?? '', { trimTo: 5, shorten: true }),
      },
    };
  }

  const finalArr = Object.entries(baseArray).map(item => ({
    key: item[0],
    ...item[1],
  }));

  return {
    metrics: finalArr,
  };
};
