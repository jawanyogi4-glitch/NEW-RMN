import {
  AdSlot,
  AudienceTargetExcludeKeywordType,
  AudienceTargetIncludeKeywordType,
  AudienceTargetKeyValuesType,
  Cohort,
  DailyMetric,
  PageCategory,
} from 'types';
import { SelectList } from '@/types/common';

export type YieldGroupKeyValuesInput = {
  name: string;
  targetingKey: string;
  type: AudienceTargetKeyValuesType;
  values?: string[];
};
export interface YieldFormInput {
  adTagIds: Array<AdSlot>;
  adType: string;
  bidType: string;
  cohortList: Array<Cohort>;
  dealType: string;
  excludeKeywordType: AudienceTargetExcludeKeywordType | null;
  excludedKeywords: Array<string> | null;
  floorPrice: string;
  iframeBusterLinks?: string;
  keyValues: Array<YieldGroupKeyValuesInput>;
  keywordType: AudienceTargetIncludeKeywordType | null;
  keywords: Array<string> | null;
  linkedSSPIds: Array<SelectList>;
  name: string;
  pageCategories: Array<PageCategory>;
  pdDealId?: string;
  pmpDealId?: string;
  priority: number | string;
  status: string;
  floorPriceCurrency: string;
}

export type TYieldFormStatus = {
  isEditMode: boolean;
  isViewMode: boolean;
};

export type YieldDashboardOverview =
  | 'totalResponses'
  | 'totalRequests'
  | 'totalImpressions'
  | 'totalClicks'
  | 'overallAdSpend'
  | 'eCPM'
  | 'ctr'
  | 'fillRate';

export type YieldDashboardOverviewList = {
  key: YieldDashboardOverview;
  item: Array<{
    title: string;
    value: string;
    periodValues: DailyMetric[];
    tooltip?: string;
  }>;
};
export interface CustomizedLabelProps {
  x: number;
  y: number;
  payload: any;
}

export enum PerformanceTitle {
  totalImpressions = 'Impressions',
  totalClicks = 'Clicks',
  ctr = 'Click-through Rate',
  adRevenue = 'Ad Revenue',
  overallAdSpend = 'Overall Ad Spend',
  eCPM = 'CPM',
}
