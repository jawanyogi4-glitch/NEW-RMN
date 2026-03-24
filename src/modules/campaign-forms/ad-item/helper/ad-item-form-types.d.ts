type FormInput = {
  advertiserId: string;
  adSize: Array<SelectList>;
  campaignName: string;
  adSlotIds: Array<{ id: number; name: string; status: boolean }>;
  bidType: BidType;
  budgetType: BudgetType;
  cohortList: Array<Cohort>;
  customId: string;
  dailyUpperLimitAmount: number | null;
  dailyUpperLimitFlag: boolean;
  demographics: Array<Demographic>;
  endDate: DateTimeType;
  excludeKeywordType: AudienceTargetExcludeKeywordType | null;
  excludedKeywords: Array<string> | null;
  freqCapPerUser: number;
  goalTarget: number;
  goalType: GoalType;
  id: string;
  isConquest: boolean;
  isFreqCapEnabled: boolean;
  keyValues: Array<AdItemKeyValues>;
  keywordType: AudienceTargetIncludeKeywordType | null;
  keywords: Array<string> | null;
  maxBidAmount: number;
  name: string;
  pacingWeight: PacingWeight;
  pageCategories: Array<PageCategory>;
  pageCategoriesExact: Array<PageCategory>;
  pageType: Array<PageType>;
  perDayBudget: number;
  placementIds: Array<{ id: number; name: string }>;
  platformIds: Array<SelectList>;
  priority: number;
  startDate: DateTimeType;
  totalBudget: number;
  type: AdItemType;
  wallet: Wallet;
  autoUpdatePageCategories: boolean;
  autoUpdateKeywords: boolean;
  isTargetingSystemGenerated: boolean;
};

export type AdItemFormInput = Partial<FormInput> & Pick<FormInput, 'platformIds' | 'pageType' | 'priority'>;

export type AdItemSectionType = 'config' | 'budget' | 'targeting';

export type AdItemFormSectionNextEvent = (
  newState: Partial<Record<AdItemSectionType, boolean>>,
  nextOpen?: AdItemSectionType,
) => void;

export type AudienceTargetingOptionType = 'page-category' | 'demographic' | 'keywords' | 'key-values';
