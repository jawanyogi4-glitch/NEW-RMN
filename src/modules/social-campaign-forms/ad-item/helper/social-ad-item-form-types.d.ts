import type { InterestChannelMatchRow } from '@/modules/social-campaign-forms/common/unified-audience-selector/interest-profile-audience.helper';
import type { FirstPartyCohortFormValue } from '@/modules/social-campaign-forms/common/unified-audience-selector/first-party-audience.helper';

export type AudienceUiState = {
  idealCustomerProfile: string;
  interestAudienceActive: boolean;
  /** In-market / purchase-intent toggle (UI-only until API exists) */
  purchaseIntentEnabled: boolean;
  interestChannelMatches?: InterestChannelMatchRow[];
};

export type UnifiedAdItemFormInput = Partial<{
  adAccounts: Array<AdAccountInput>;
  adTypes: Array<string>;
  autoOptimizeCohort: boolean;
  bidStrategy: string;
  bidStrategyGoalValue: string;
  blockedApps: Array<string>;
  blockedCategories: Array<string>;
  blockedDomains: Array<string>;
  budgetPacing: string;
  campaignId: string;
  categories: Array<string>;
  context: {
    categories?: Array<PageCategoryWithExact>;
    keywords?: Array<string>;
    matchType?: EnumMatchType;
    negativeKeywords?: Array<string>;
    negativeMatchType?: EnumMatchType;
  };
  currency: string;
  dailyBudget: number;
  dealType: string;
  dealDetail: {
    dealIds?: Array<string>;
    price?: number;
    exchange?: Array<string>;
  };
  devices: string;
  endDate: string;
  frequencyCap: number;
  frequencyCapDurationDays: number;
  genders: string;
  geographies: Array<UnifiedGeographyInput>;
  goalBid: number;
  interests: Array<string>;
  // TODO: Fix Type Later
  inventory: any;
  languages: Array<string>;
  lifetimeBudget: number;
  maxAge: number;
  maxBid: number;
  minAge: number;
  name: string;
  operatingSystems: Array<string>;
  platforms: string;
  startImmediately?: boolean;
  startDate: string;
  firstPartyCohorts: Array<FirstPartyCohortFormValue>;
  audienceUi?: AudienceUiState;
  audience?: UnifiedAdItemAudienceInput;
  useCategoriesForAudience: boolean;
  bidStrategyGoalValue?: number | string;
  channelSpecificDetails: {
    youtubeChannelLinks?: Array<LabeledUrlValue>;
    youtubeVideoLinks?: Array<LabeledUrlValue>;
    websiteUrls?: Array<string>;
    appLinks?: Array<string>;
  };
}>;

export type LabeledUrlValue = {
  label?: string;
  url?: string;
};

export type UnifiedAudienceTargetingOptionType =
  | 'page-category'
  | 'demographic'
  | 'keywords'
  | 'geographies'
  | 'placements'
  | 'userLevel'
  | 'inventory'
  | 'audience';
