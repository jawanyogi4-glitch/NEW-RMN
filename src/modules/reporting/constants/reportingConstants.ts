import { ReportMetric } from 'types';

export const CAMPAIGN_METRIC_OPTIONS = {
  'Total Ad Spend': ReportMetric.TotalAdSpent,
  'Total Revenue': ReportMetric.TotalRevenue,
  'Total ROAS': ReportMetric.TotalRoas,
  'AVG CPM': ReportMetric.AvgCpm,
  'Total CTR': ReportMetric.TotalCtr,
  'Total Impression': ReportMetric.TotalImpression,
  'Total Clicks': ReportMetric.TotalClicks,
};

export const UNIFIED_CAMPAIGN_METRIC_OPTIONS = {
  'Total Budget': ReportMetric.TotalBudget,
  'Total Spend': ReportMetric.TotalCost,
  'Platform Fee': ReportMetric.PlatformCost,
  'Media Cost': ReportMetric.MediaCost,
  'Total Ad Spend (Since Start & Daily)': ReportMetric.TotalAdSpent,
  'Total Revenue Attributed (Since Start & Daily)': ReportMetric.TotalRevenue,
  'Daily Impression': ReportMetric.TotalImpression,
  'Daily Views': ReportMetric.TotalViews,
  'Daily Clicks': ReportMetric.TotalClicks,
  'Avg CTR(%)': ReportMetric.TotalCtr,
  'Cumulative ROAS': ReportMetric.TotalRoas,
  'Avg eCPM & Avg eCPC (Day Level)': ReportMetric.AvgCpm,
};

export const UNIFIED_CREATIVE_METRIC_OPTIONS = {
  'Daily Impression': ReportMetric.TotalImpression,
  'Daily Clicks': ReportMetric.TotalClicks,
  'Avg CTR(%)': ReportMetric.TotalCtr,
};

export const SHARE_OF_VOICE_METRIC_OPTIONS = {
  'Total Ad Spend': ReportMetric.TotalAdSpent,
  'Total CTR': ReportMetric.TotalCtr,
  'Total Impression': ReportMetric.TotalImpression,
  'Total Clicks': ReportMetric.TotalClicks,
  'Avg Bid': ReportMetric.AvgBid,
  'Share of Total Impression': ReportMetric.ShareTotalImpression,
  'Share of Total Ad Spend': ReportMetric.ShareTotalAdSpent,
};

export const INVENTORY_METRIC_OPTIONS = {
  'Total Request': ReportMetric.TotalRequest,
  'Total Impression': ReportMetric.TotalImpression,
  'Total Clicks': ReportMetric.TotalClicks,
  'Total Responses': ReportMetric.TotalResponse,
  'Fill Rate (%)': ReportMetric.FillRate,
  'Avg eCPM': ReportMetric.AvgEcpm,
  'Avg Bid': ReportMetric.AvgBid,
  'CTR (%)': ReportMetric.TotalCtr,
};

export const INVENTORY_KEYWORD_METRIC_OPTIONS = {
  'Total Request': ReportMetric.TotalRequest,
  'Total Impression': ReportMetric.TotalImpression,
  'Total Clicks': ReportMetric.TotalClicks,
  'Total Responses': ReportMetric.TotalResponse,
  'Total Ad Spend': ReportMetric.TotalAdSpent,
  'Fill Rate (%)': ReportMetric.FillRate,
  'Avg Bid': ReportMetric.AvgBid,
  'CTR (%)': ReportMetric.TotalCtr,
};

export const CREATIVE_METRIC_OPTIONS = {
  'Ad Spend': ReportMetric.TotalAdSpent,
  'Ad Revenue': ReportMetric.TotalRevenue,
  'Avg CPC': ReportMetric.AvgEcpc,
  'ROAS': ReportMetric.TotalRoas,
  'Total CTR': ReportMetric.TotalCtr,
  'Total Impression': ReportMetric.TotalImpression,
  'Total Clicks': ReportMetric.TotalClicks,
};

export enum INVENTORY_AD_TYPE_OPTIONS {
  'Native Fixed' = 'NATIVE_FIXED',
  'Native Dynamic' = 'NATIVE_DYNAMIC',
  'Display Ad' = 'DISPLAY',
  'Product Ad' = 'PRODUCT',
  'Video Ad' = 'VIDEO',
}

export const CARTER_CAMPAIGN_METRIC_OPTIONS = {
  'Total Ad Spend': ReportMetric.TotalAdSpent,
  // 'Delivery Cost': ReportMetric,
  'Platform Cost': ReportMetric.PlatformCost,
  'Media Cost': ReportMetric.MediaCost,
  'Attributed Revenue': ReportMetric.TotalRevenue,
  Impressions: ReportMetric.TotalImpression,
  Clicks: ReportMetric.TotalClicks,
  CTR: ReportMetric.TotalCtr,
  'Avg CPM': ReportMetric.AvgCpm,
  'Avg CPC': ReportMetric.AvgEcpc,
  'Avg CPA': ReportMetric.AvgCpa,
  ROAS: ReportMetric.TotalRoas,
};

export const CARTER_AD_ITEM_METRIC_OPTIONS = {
  Impressions: ReportMetric.TotalImpression,
  Clicks: ReportMetric.TotalClicks,
  CTR: ReportMetric.TotalCtr,
  // 'Delivery Cost': ReportMetric,
  'Platform Cost': ReportMetric.PlatformCost,
  'Media Cost': ReportMetric.MediaCost,
  'Total Ad Spend': ReportMetric.TotalAdSpent,
  'Avg Bid': ReportMetric.AvgBid,
  'Avg CPM': ReportMetric.AvgCpm,
  'Avg CPC': ReportMetric.AvgEcpc,
};

export const CARTER_CREATIVE_METRIC_OPTIONS = {
  Impressions: ReportMetric.TotalImpression,
  Clicks: ReportMetric.TotalClicks,
  CTR: ReportMetric.TotalCtr,
  'Share of Voice (within ad item)': ReportMetric.ShareOfVoice,
};

export const CARTER_DEAL_METRIC_OPTIONS = {
  Impressions: ReportMetric.TotalImpression,
  Clicks: ReportMetric.TotalClicks,
  CTR: ReportMetric.TotalCtr,
  'Budget Spent': ReportMetric.TotalAdSpent,
  'Bid Count': ReportMetric.TotalBidCount,
  'Bid Amount ': ReportMetric.TotalBidAmount,
  'Ad Item Bid (Average)': ReportMetric.AvgBid,
};
