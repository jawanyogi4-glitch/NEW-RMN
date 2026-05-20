import {
  AdItemInput,
  AdItemType,
  AudienceTargetExcludeKeywordType,
  AudienceTargetIncludeKeywordType,
  BidType,
  BudgetType,
  GoalType,
  PageCategory,
  TargetingSourceType,
} from 'types';
import { SelectList } from '@/types/common';

export type AdItemFormInput = Omit<
  AdItemInput,
  | 'adSize'
  | 'adSlotIds'
  | 'cohortList'
  | 'placementIds'
  | 'platformIds'
  | 'pageCategories'
  | 'pageCategoriesExact'
  | 'pageCategoriesInput'
  | 'pageCategoriesExactInput'
  | 'pageCategoriesExactResponse'
  | 'keywords'
  | 'excludedKeywords'
> & {
  id?: string;
  advertiserId: string;
  adSize: Array<SelectList>;
  adSlotIds: Array<{ id: number; name: string; status: boolean }>;
  bidType: BidType;
  budgetType: BudgetType;
  campaignName?: string;
  cohortList: Array<Cohort>;
  demographics: Array<Demographic>;
  endDate: DateTimeType;
  excludeKeywordType: AudienceTargetExcludeKeywordType;
  goalType: GoalType;
  keywordType: AudienceTargetIncludeKeywordType;
  keyValues: Array<AdItemKeyValues>;
  pageCategoriesInput: Array<{ category: PageCategory; targetingSourceType: TargetingSourceType }>;
  pageCategoriesExactInput: Array<{ category: PageCategory; targetingSourceType: TargetingSourceType }>;
  keywordsInput: Array<TargetingValueWithSourceType<string>>;
  excludedKeywordsInput: Array<TargetingValueWithSourceType<string>>;
  placementIds: Array<{ id: number; name: string }>;
  platformIds: Array<SelectList>;
  startDate: DateTimeType;
  wallet: Wallet;
  type: AdItemType;
};

export type AdItemSectionType = 'config' | 'budget' | 'targeting';

export type AdItemFormSectionNextEvent = (
  newState: Partial<Record<AdItemSectionType, boolean>>,
  nextOpen?: AdItemSectionType,
) => void;

export type AudienceTargetingOptionType = 'page-category' | 'demographic' | 'keywords' | 'key-values';

export type TargetingValueWithSourceType<T> = {
  value: T;
  targetingSourceType: TargetingSourceType;
};
