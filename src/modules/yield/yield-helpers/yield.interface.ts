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
  | 'totalRequests'
  | 'totalResponses'
  | 'fillRate'
  | 'ctr'
  | 'totalImpressions'
  | 'overallAdSpend'
  | 'totalClicks'
  | 'bidsWon'
  | 'renderRate'
  | 'eCPC'
  | 'eCPM';

export type YieldDashboardOverviewList = {
  key: YieldDashboardOverview;
  title: string;
  value: string;
  growth: number;
  currentPeriodValues: DailyMetric[];
  previousPeriodValues: DailyMetric[];
};

export interface CustomizedLabelProps {
  x: number;
  y: number;
  payload: any;
}
