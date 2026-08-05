import capitalize from 'lodash/capitalize';
import {
  StatusType,
  PacingWeight,
  BidType,
  GoalType,
  TemplateSize,
  BudgetType,
  SlotType,
  ActivityType,
  ReportScheduleFreq,
  ReportType,
  ReportScheduleTime,
  WalletChannel,
  WalletPaymentMethod,
  Currency,
  AudienceTargetIncludeKeywordType,
  AudienceTargetExcludeKeywordType,
  WalletKind,
  WalletType,
  SspDealType,
  AuctionType,
  SspBiddingType,
  YieldGroupBidType,
  CampaignObjective,
  OptimizationGoalType,
  DestinationType,
  Gender,
  DeviceType,
  PlatformType,
  CallToAction,
  BidStrategyType,
  MediaCatalogSizeType,
  OffsiteStatusType,
  PerformanceMatchingType,
  TargetingPerfGroupByType,
  LedgerDirection,
  LedgerEventType,
  UserGroupTeamSizeType,
} from 'types';
import { WalletPaymentOption } from '@/modules/wallets/common/wallet.common';
import { AudienceType } from '@/models';
import { AD_ITEM_TYPE, ADD_ITEM_PRIORITY, BOOLEAN_ENUM } from './constants';
import { toTitleCase } from './helpers';
import { Languages } from './language.list';

const AdTypeIds = ['nativeFixed', 'nativeDynamic', 'productAd', 'displayAd', 'videoAd'];

export const ADUNIT_SELECT_OPTIONS = [{ label: 'Disable Unit', value: 'disable' }];

export const AD_TYPE_OPTIONS = Object.entries(AD_ITEM_TYPE).map(([key, value], index) => ({
  label: value,
  value: key,
  id: AdTypeIds[index],
}));

export const AD_PRIORITY = [
  ADD_ITEM_PRIORITY.PUBLISHER_AD,
  ADD_ITEM_PRIORITY.SPONSORED_AD,
  ADD_ITEM_PRIORITY.STANDARD_AD,
  ADD_ITEM_PRIORITY.EXCHANGE_AD,
  ADD_ITEM_PRIORITY.IN_HOUSE_AD,
];

export const AD_PRIORITY_FILTER_OPTIONS = AD_PRIORITY.map((item, index) => ({ label: item, value: `${index + 1}` }));

export const AD_PRIORITY_OPTIONS = AD_PRIORITY.map((item, index) => ({
  label: `${index + 1}. ${item}`,
  value: index + 1,
}));

export const BOOLEAN_OPTIONS = Object.values(BOOLEAN_ENUM).map(item => ({ label: item, value: item }));

export const STATUS_OPTIONS = [
  { label: 'All Status', value: 'all' },
  ...Object.values(StatusType).map(item => ({ label: capitalize(item), value: item })),
];

export enum ACTIVE_STATUS_TYPE {
  Online = 'ACTIVE_online',
  Offline = 'ACTIVE_offline',
  UnderReview = 'ACTIVE_underReview',
}

export const STATUS_OPTIONS_WITH_LIVE = [
  { label: 'All Status', value: 'all' },
  { label: 'Active + Online', value: ACTIVE_STATUS_TYPE.Online },
  { label: 'Active + Offline', value: ACTIVE_STATUS_TYPE.Offline },
  ...Object.values(StatusType).map(item => ({ label: capitalize(item), value: item })),
];

// Add Under Review on 1th position
export const STATUS_OPTIONS_WITH_LIVE_AND_UNDER_REVIEW = [
  { label: 'All Status', value: 'all' },
  { label: 'Active + Under Review', value: ACTIVE_STATUS_TYPE.UnderReview },
  ...STATUS_OPTIONS_WITH_LIVE.filter(item => item.value !== 'all'),
];

enum SocialChannelStatusType {
  All = 'all',
  Play = 'PLAY',
  Paused = 'PAUSED',
}

export const SOCIAL_CHANNEL_STATUS = [
  ...Object.values(SocialChannelStatusType).map(item => ({ label: capitalize(item), value: item })),
];

export const SOCIAL_CAMPAIGN_STATUS = [
  { label: 'Active', value: OffsiteStatusType.Active },
  { label: 'Draft', value: OffsiteStatusType.Draft },
  { label: 'Paused', value: OffsiteStatusType.Paused },
];

export const CAMPAIGN_ARCHIVED_STATUS = [
  { label: 'Completed', value: OffsiteStatusType.Completed },
  { label: 'Inactive', value: OffsiteStatusType.Inactive },
];

export const SOCIAL_AD_ITEM_STATUS = [
  { label: 'Active', value: OffsiteStatusType.Active },
  { label: 'Completed', value: OffsiteStatusType.Completed },
  { label: 'Draft', value: OffsiteStatusType.Draft },
  { label: 'Inactive', value: OffsiteStatusType.Inactive },
  { label: 'Paused', value: OffsiteStatusType.Paused },
];

export const SOCIAL_CREATIVE_STATUS = [
  { label: 'Active', value: OffsiteStatusType.Active },
  { label: 'Completed', value: OffsiteStatusType.Completed },
  { label: 'Draft', value: OffsiteStatusType.Draft },
  { label: 'Inactive', value: OffsiteStatusType.Inactive },
  { label: 'Paused', value: OffsiteStatusType.Paused },
];

export const AD_PACING_OPTIONS = [
  {
    label: 'Uniform',
    value: PacingWeight.Uniform,
  },
  {
    label: 'As soon as possible',
    value: PacingWeight.Asap,
  },
];

export const PERFORMANCE_GOAL_OPTIONS = [
  {
    label: 'Maximize number of landing page views',
    value: OptimizationGoalType.LandingPageViews,
  },
  {
    label: 'Maximize number of Link clicks',
    value: OptimizationGoalType.LinkClicks,
  },
  {
    label: 'Maximize daily Unique reach',
    value: OptimizationGoalType.Reach,
  },
  {
    label: 'Maximize number of impressions',
    value: OptimizationGoalType.Impressions,
  },
];

export const CONVERSION_LOCATIONS_OPTIONS = [
  {
    label: 'Website',
    value: DestinationType.Website,
  },
  {
    label: 'App',
    value: DestinationType.App,
  },
];

export const FACEBOOK_PAGES = [
  {
    label: 'Id',
    value: 'ID',
  },
  {
    label: 'Page',
    value: 'PAGE',
  },
];

export const INSTAGRAM_PAGES = [
  {
    label: 'Id',
    value: 'ID',
  },
  {
    label: 'Page',
    value: 'PAGE',
  },
];

export const BID_TYPE_OPTIONS = [
  {
    label: 'Fixed Bid',
    value: BidType.Fixed,
  },
  {
    label: 'Dynamic',
    value: BidType.Dynamic,
  },
];

export const GOAL_OPTIONS = {
  [GoalType.Cpm]: {
    label: 'Cost Per Mille(CPM)',
    value: GoalType.Cpm,
  },
  [GoalType.Cpc]: {
    label: 'Cost Per Click(CPC)',
    value: GoalType.Cpc,
  },
  [GoalType.FlatRate]: {
    label: 'Flat Rate',
    value: GoalType.FlatRate,
  },
};

export const KEYWORD_OPTIONS = {
  [AudienceTargetIncludeKeywordType.BroadMatch]: {
    label: 'Broad match',
    value: AudienceTargetIncludeKeywordType.BroadMatch,
    infoText: 'Shows ads for searches contextually related to your keyword',
  },
  [AudienceTargetIncludeKeywordType.ExactMatch]: {
    label: 'Exact match',
    value: AudienceTargetIncludeKeywordType.ExactMatch,
    infoText: 'Shows ads only for searches that closely match your exact keyword',
  },
  [AudienceTargetIncludeKeywordType.PhraseMatch]: {
    label: 'Phrase match',
    value: AudienceTargetIncludeKeywordType.PhraseMatch,
    infoText: 'Shows ads for searches containing your keyword in any order',
  },
};

export const EXCLUDE_KEYWORD_OPTIONS = {
  [AudienceTargetExcludeKeywordType.PhraseMatch]: {
    label: 'Phrase match',
    value: AudienceTargetExcludeKeywordType.PhraseMatch,
    infoText: 'Excludes ads if the search query contains the phrase of the negative keyword',
  },
  [AudienceTargetExcludeKeywordType.ExactMatch]: {
    label: 'Exact match',
    value: AudienceTargetExcludeKeywordType.ExactMatch,
    infoText: 'Excludes ads only if the search query matches the negative keyword exactly',
  },
};

export const MEDIA_FILE_TYPE = [
  {
    label: 'Image',
    value: MediaCatalogSizeType.Image,
  },
  {
    label: 'Video',
    value: MediaCatalogSizeType.Video,
  },
];

export const TEMPLATE_SIZE = [
  {
    label: 'Native Dynamic',
    value: TemplateSize.NativeDynamic,
  },
  {
    label: 'Native Fixed',
    value: TemplateSize.NativeFixed,
  },
];
export const ADVERTISER_TYPES = [
  {
    label: 'Food',
    value: 'FOOD',
  },
  {
    label: 'Supplies and Accessories',
    value: 'SUPPLIES AND ACCESSORIES',
  },
  {
    label: 'Health and Wellness',
    value: 'HEALTH AND WELLNESS',
  },
  {
    label: 'Services',
    value: 'SERVICES',
  },
  {
    label: 'Equipments',
    value: 'EQUIPMENTS',
  },
  {
    label: 'Default',
    value: 'DEFAULT',
  },
].map(item => ({ ...item, id: item.value }));

export const TIME_PICKER_START_DATE = new Array(24).fill('').map((_, index) => ({
  label: `${index.toString().padStart(2, '0')}: 00`,
  value: `${index.toString().padStart(2, '0')}:00`,
}));

export const NON_ZERO_TIME_PICKER_END_DATE = [
  ...TIME_PICKER_START_DATE.filter(option => option.value !== '00:00'),
  { label: '23: 59', value: '23:59' },
];

export const TIME_PICKER_END_DATE = new Array(24).fill('').map((_, index) => {
  const currentHour = index.toString().padStart(2, '0');
  const previousHour = index === 0 ? '23' : (index - 1).toString().padStart(2, '0');

  return {
    label: `${currentHour}: 00`,
    value: index === 0 ? '23:59' : `${previousHour}:59`,
  };
});

export const BUDGET_OPTIONS = [
  {
    label: toTitleCase(BudgetType.Lifetime),
    value: BudgetType.Lifetime,
  },
  {
    label: toTitleCase(BudgetType.Daily),
    value: BudgetType.Daily,
  },
];

export const GENDER_OPTIONS = [
  {
    label: toTitleCase(Gender.Unknown),
    value: Gender.Unknown,
  },
  {
    label: toTitleCase(Gender.Male),
    value: Gender.Male,
  },
  {
    label: toTitleCase(Gender.Female),
    value: Gender.Female,
  },
];

export const PLACEMENT_DATA_FILTER_OPTIONS = [
  { label: 'All Data', value: 'all' },
  { label: 'Open', value: 'open' },
  { label: 'Advertiser-Specific', value: 'advertiser' },
];

export const STATUS_FILTER_MENU = [
  { label: 'All Status', value: 'all' },
  { label: 'Inactive', value: 'false' },
  { label: 'Active', value: 'true' },
];

export const ADTYPE_FILTER_OPTIONS = [
  { label: 'All Ad Types', value: 'all' },
  { label: 'Display Ad', value: SlotType.Display },
  { label: 'Native Fixed', value: SlotType.NativeFixed },
  { label: 'Native Dynamic', value: SlotType.NativeDynamic },
  { label: 'Product Ad', value: SlotType.Product },
  { label: 'Video Ad', value: SlotType.Video },
];

export const REQUEST_TYPE = [
  { label: 'All', value: 'all' },
  { label: 'New Campaign', value: 'newCampaign' },
  { label: 'Add Ad Item', value: 'addAdItem' },
  { label: 'Add Creative', value: 'addCreative' },
  { label: 'Edit Ad Item', value: 'editAdItem' },
  { label: 'Edit Creative', value: 'editCreative' },
];

export const SLOT_TYPE_OPTIONS = [
  { label: 'Display Ad', value: SlotType.Display },
  { label: 'Native Fixed', value: SlotType.NativeFixed },
  { label: 'Native Dynamic', value: SlotType.NativeDynamic },
  { label: 'Product Ad', value: SlotType.Product },
  { label: 'Video Ad', value: SlotType.Video },
];

export const REPORT_TYPE_OPTIONS = [
  { label: 'All Report Types', value: 'all' },
  { label: 'Campaign', value: ReportType.Campaign },
  { label: 'Inventory', value: ReportType.Inventory },
  { label: 'Inventory - Keyword and Category', value: ReportType.InventoryKeywordCategory },
  { label: 'Wallet', value: ReportType.Wallet },
  { label: 'Share of Voice', value: ReportType.ShareOfVoice },
  { label: 'Ad Item', value: ReportType.AdItem },
  { label: 'Creative', value: ReportType.Creative },
  { label: 'Yield Group', value: ReportType.YieldGroup },
  // { label: 'Yield Ad Tag Keyword Category', value: ReportType.YieldAdTagKeywordCategory },
  { label: 'Supply Side Platform Provider', value: ReportType.SupplySidePlatformProvider },
];

export const CAMPAIGN_LEVEL_REPORT_OPTIONS = [
  { label: 'All Report Types', value: 'all' },
  { label: 'Campaign', value: ReportType.Campaign },
  { label: 'Ad Item', value: ReportType.AdItem },
  { label: 'Creative', value: ReportType.Creative },
];

export const COMPREHENSIVE_LEVEL_REPORT_OPTIONS = [
  { label: 'All Report Types', value: 'all' },
  { label: 'Campaign', value: ReportType.Campaign },
  { label: 'Financial', value: ReportType.Financial },
  { label: 'Credit Card - Transaction', value: ReportType.CreditCardTransaction },
  { label: 'Credit Card - Wallet', value: ReportType.CreditCardWallet },
  { label: 'Inventory', value: ReportType.Inventory },
  { label: 'Inventory - Keyword and Category', value: ReportType.InventoryKeywordCategory },
  { label: 'Wallet', value: ReportType.Wallet },
  { label: 'Share of Voice', value: ReportType.ShareOfVoice },
  { label: 'Ad Item', value: ReportType.AdItem },
  { label: 'Creative', value: ReportType.Creative },
  { label: 'Yield Group', value: ReportType.YieldGroup },
  // { label: 'Yield Ad Tag Keyword Category', value: ReportType.YieldAdTagKeywordCategory },
  { label: 'Supply Side Platform Provider', value: ReportType.SupplySidePlatformProvider },
];

export const SCHEDULE_TYPE_OPTIONS = [
  { label: 'All Schedule', value: 'all' },
  { label: 'Daily', value: ReportScheduleFreq.Daily },
  { label: 'Weekly', value: ReportScheduleFreq.Weekly },
  { label: 'Monthly', value: ReportScheduleFreq.Monthly },
];

export const DEVICE_OPTIONS = [
  { label: 'Mobile', value: DeviceType.Mobile },
  { label: 'Desktop', value: DeviceType.Desktop },
];

export const SOCIAL_PLATFORMS_OPTIONS = [
  { label: 'Facebook', value: PlatformType.Facebook },
  { label: 'Instagram', value: PlatformType.Instagram },
  { label: 'Messenger', value: PlatformType.Messenger },
];

export const ACTIVITY_TYPE_OPTIONS = [
  { label: 'All Activity', value: 'all' },
  ...Object.values(ActivityType).map(item => ({ label: toTitleCase(item), value: item })),
];

export const REPORTING_FREQUENCIES = [
  { label: 'Daily', value: ReportScheduleFreq.Daily },
  { label: 'Weekly', value: ReportScheduleFreq.Weekly },
  { label: 'Monthly', value: ReportScheduleFreq.Monthly },
];

export const getTimeFrequencyLabel = (type: ReportScheduleFreq, item: string) => {
  let label = item.split(`${type}_`)[1] ?? '';
  if (label) {
    if (type === ReportScheduleFreq.Daily) {
      label = `${label.slice(0, 2)}:${label.slice(2)}`;
    } else if (type === ReportScheduleFreq.Weekly) {
      label = toTitleCase(label);
    } else {
      label = label
        .split('_')
        .map(labelItem => toTitleCase(labelItem))
        .join(' ');
    }
  }
  return label;
};

export const Week = [
  {
    label: 'Monday',
    value: 'MONDAY',
  },
  {
    label: 'Tuesday',
    value: 'TUESDAY',
  },
  {
    label: 'Wednesday',
    value: 'WEDNESDAY',
  },
  {
    label: 'Thursday',
    value: 'THURSDAY',
  },
  {
    label: 'Friday',
    value: 'FRIDAY',
  },
  {
    label: 'Saturday',
    value: 'SATURDAY',
  },
  {
    label: 'Sunday',
    value: 'SUNDAY',
  },
];

export const getTimeFrequencies = (type: ReportScheduleFreq) => {
  const sorter: any = {
    [ReportScheduleTime.WeeklyMonday]: 1,
    [ReportScheduleTime.WeeklyTuesday]: 2,
    [ReportScheduleTime.WeeklyWednesday]: 3,
    [ReportScheduleTime.WeeklyThursday]: 4,
    [ReportScheduleTime.WeeklyFriday]: 5,
    [ReportScheduleTime.WeeklySaturday]: 6,
    [ReportScheduleTime.WeeklySunday]: 7,
  };

  let options = Object.values(ReportScheduleTime)
    .filter(item => item.startsWith(`${type}_`))
    .map(item => {
      return { label: getTimeFrequencyLabel(type, item), value: item };
    });

  if (type === ReportScheduleFreq.Weekly) {
    options = options.sort((a, b) => {
      return sorter[a.value] > sorter[b.value] ? 1 : -1;
    });
  }
  return options;
};

export const PARTIAL_STATUS_OPTIONS = [
  {
    label: 'Active',
    value: StatusType.Active,
  },
  {
    label: 'Inactive',
    value: StatusType.Inactive,
  },
];

export const AUDIENCE_TYPE_OPTIONS = [
  {
    label: 'All Types',
    value: 'all',
  },
  {
    label: 'Static',
    value: AudienceType.CSV,
  },
  {
    label: 'Dynamic',
    value: AudienceType.DYNAMIC,
  },
  {
    label: 'Combination',
    value: AudienceType.COMBINATION,
  },
];

export const WALLET_CHANNELS = [
  {
    label: 'On-Site',
    value: WalletChannel.OnSite,
  },
  {
    label: 'Off-Site',
    value: WalletChannel.OffSite,
  },
  {
    label: 'Social-Media',
    value: WalletChannel.SocialMedia,
  },
];

export const WALLET_TYPE_OPTIONS = [
  {
    label: 'Advertiser-Specific',
    value: WalletType.AdvertiserSpecific,
  },
  {
    label: 'Parent Level',
    value: WalletType.ParentLevel,
  },
  {
    label: 'Open',
    value: WalletType.Open,
  },
];

export const WALLET_KIND_OPTIONS = [
  {
    label: 'On-Site Wallet',
    value: WalletKind.Onsite,
  },
  {
    label: 'Off-Site Wallet',
    value: WalletKind.Offsite,
  },
];

export const WALLET_PAYMENT_OPTIONS: WalletPaymentOption[] = [
  {
    label: 'Legal Contract',
    value: WalletPaymentMethod.Contract,
  },
];

export const WALLET_PAYMENT_CREDIT_CARD_OPTION: WalletPaymentOption = {
  label: 'Credit Card',
  value: WalletPaymentMethod.CreditCard,
};

export const CURRENCY_OPTIONS = Object.values(Currency).map(item => ({ label: item, value: item }));

export const SSP_DEAL_OPTIONS = Object.entries(SspDealType).map(([_key, value]) => ({
  label: value,
  value: value,
}));

export const SSP_AUCTION_OPTIONS = Object.values(AuctionType).map(value => ({
  label: toTitleCase(value),
  value: value,
}));

export const SSP_BIDDING_OPTIONS = Object.values(SspBiddingType).map(value => ({
  label: toTitleCase(value),
  value: value,
}));

export const SSP_LANGUAGE_OPTIONS = Object.entries(Languages).map(([value, label]) => ({
  label,
  value,
}));

export const YIELD_BID_OPTIONS = Object.values(YieldGroupBidType).map(item => ({
  label: item.toUpperCase(),
  value: item,
}));

export const CAMPAIGN_BID_STRATEGY = [
  {
    label: 'Highest Volume',
    value: BidStrategyType.HighestVolume,
  },
  {
    label: 'Cost Per Result Goal',
    value: BidStrategyType.CostPerResultGoal,
  },
  {
    label: 'BidCap',
    value: BidStrategyType.BidCap,
  },
];

export enum CampaignGoalType {
  Cpc = 'CPC',
  Cpm = 'CPM',
}

export const CAMPAIGN_GOAL_OPTIONS = [
  {
    label: 'Cost Per Mille (CPM)',
    value: CampaignGoalType.Cpm,
  },
  {
    label: 'Cost Per Click (CPC)',
    value: CampaignGoalType.Cpc,
  },
];

export const CALL_TO_ACTIONS_OPTIONS = [
  // {
  //   label: 'Buy Now',
  //   value: CallToAction.BuyNow,
  // },
  {
    label: 'Learn More',
    value: CallToAction.LearnMore,
  },
  {
    label: 'Shop Now',
    value: CallToAction.ShopNow,
  },
];

export enum ConversionLocation {
  Website = 'WEBSITE',
  App = 'APP',
}

export enum SocialCreativeAdOptions {
  CreateAd = 'CREATE_AD',
}

export enum InstagramAccountOptions {
  Id = 'ID',
  Page = 'PAGE',
}

export enum FaceBookPageOptions {
  Id = 'ID',
  Page = 'PAGE',
}

export const CONVERSION_LOCATION_OPTIONS = {
  [ConversionLocation.Website]: {
    label: 'Website',
    value: ConversionLocation.Website,
  },
  [ConversionLocation.App]: {
    label: 'App',
    value: ConversionLocation.App,
  },
};

export const SOCIAL_CREATIVE_AD_TYPE_OPTIONS = [
  {
    label: 'Create Ad',
    value: SocialCreativeAdOptions.CreateAd,
  },
];

export enum SocialCreativeFormatOptions {
  Image = 'IMAGE',
}

export const SOCIAL_CREATIVE_FORMAT_OPTIONS = [
  {
    label: 'Image',
    value: SocialCreativeFormatOptions.Image,
  },
];

export const FACEBOOK_PAGE_OPTIONS = [
  {
    label: 'Id',
    value: FaceBookPageOptions.Id,
  },
  {
    label: 'Page',
    value: FaceBookPageOptions.Page,
  },
];
export const INSTAGRAM_ACCOUNT_OPTIONS = [
  {
    label: 'Id',
    value: InstagramAccountOptions.Id,
  },
  {
    label: 'Page',
    value: InstagramAccountOptions.Page,
  },
];

export const STRATEGY_OPTIONS = {
  [CampaignObjective.Awareness]: [
    { label: 'Highest Volume', value: BidStrategyType.HighestVolume },
    { label: 'Cost per result goal', value: BidStrategyType.CostPerResultGoal },
    { label: 'Bid cap', value: BidStrategyType.BidCap },
  ],
  [CampaignObjective.Traffic]: [
    { label: 'Highest Volume', value: BidStrategyType.HighestVolume },
    { label: 'Cost per result goal', value: BidStrategyType.CostPerResultGoal },
    { label: 'Bid cap', value: BidStrategyType.BidCap },
  ],
  // [CampaignObjective.Sales]: [{ label: 'Highest Volume', value: BidStrategyType.HighestVolume }],
};

export const BILLING_STRATEGY_OPTIONS = {
  [CampaignObjective.Awareness]: [
    {
      label: 'Cost Per Mille (CPM)',
      value: CampaignGoalType.Cpm,
    },
  ],
  [CampaignObjective.Traffic]: [
    {
      label: 'Cost Per Mille (CPM)',
      value: CampaignGoalType.Cpm,
    },
    {
      label: 'Cost Per Click (CPC)',
      value: CampaignGoalType.Cpc,
    },
  ],
};

export enum LocalCampaignObjective {
  Awareness = 'AWARENESS',
  Traffic = 'TRAFFIC',
}

export const AD_POSITION_OPTIONS = [
  { label: 'ATF', value: 'ATF' },
  { label: 'Product Listing', value: 'PRODUCT_LISTING' },
  { label: 'Shopping Feed', value: 'SHOPPING_FEED' },
  { label: 'Review Content', value: 'REVIEW_CONTENT' },
];

export const TARGETING_PERFORMANCE_TYPE_OPTIONS = [
  { label: 'Ad Item', value: PerformanceMatchingType.AdItem },
  { label: 'Creative', value: PerformanceMatchingType.Creative },
];

export const AD_ITEM_KEYWORD_PERFORMANCE_GROUP_BY_OPTIONS = [
  { label: 'Keyword', value: TargetingPerfGroupByType.Keyword },
];

export const AD_ITEM_CATEGORY_PERFORMANCE_GROUP_BY_OPTIONS = [
  { label: 'Page Category', value: TargetingPerfGroupByType.PageCategory },
];

export const AD_ITEM_AD_TAG_PERFORMANCE_GROUP_BY_OPTIONS = [{ label: 'Ad Tag', value: TargetingPerfGroupByType.AdTag }];

export const LEDGER_DIRECTION_OPTIONS = [
  { label: 'Credit', value: LedgerDirection.Credit },
  { label: 'Debit', value: LedgerDirection.Debit },
];

export const LEDGER_EVENT_TYPE_OPTIONS = [
  { label: 'Allocate', value: LedgerEventType.Allocate },
  { label: 'Fund CC', value: LedgerEventType.FundCc },
  { label: 'Fund IO', value: LedgerEventType.FundIo },
  { label: 'Refund', value: LedgerEventType.Refund },
  { label: 'Shared Reallocate', value: LedgerEventType.SharedReallocate },
  { label: 'Transfer', value: LedgerEventType.Transfer },
];

export const TEAM_SIZE_OPTIONS = [
  { label: '0 - 5 members', value: UserGroupTeamSizeType.Range_0_5 },
  { label: '6 - 10 members', value: UserGroupTeamSizeType.Range_6_10 },
  { label: '11 - 15 members', value: UserGroupTeamSizeType.Range_11_15 },
  { label: '16 - 20 members', value: UserGroupTeamSizeType.Range_16_20 },
  { label: '20+ members', value: UserGroupTeamSizeType.RangePlus_20 },
];
