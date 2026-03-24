import ROUTES from '@/common/routes';

export const CREATIVE_AUTO_APPROVAL_KEYS = [
  { label: 'Auto Update Keywords', key: 'autoUpdateKeywords' },
  { label: 'Auto Update Page Category', key: 'autoUpdatePageCategories' },
  {
    label: 'Alt Text',
    key: 'alternateText',
  },
  {
    label: 'Click-Through URL',
    key: 'clickThroughUrl',
  },
  {
    label: 'Click URL',
    key: 'clickUrl',
  },
  {
    label: 'Content URL',
    key: 'contentUrl',
  },
  {
    label: 'Companion Ad',
    key: 'companionAd',
  },
  {
    label: 'Companion Ad Type',
    key: 'companionAdType',
  },
  {
    label: 'Companion Metadata',
    key: 'companionMetadata',
  },
  {
    label: 'Conversion URL',
    key: 'conversionUrl',
  },
  {
    label: 'Creative Name',
    key: 'name',
  },
  {
    label: 'Creative Size',
    key: 'adSize',
  },
  {
    label: 'Creative Type',
    key: 'sizeType',
  },
  {
    label: 'Duration',
    key: 'duration',
  },
  {
    label: 'End Date',
    key: 'endDate',
  },
  {
    label: 'Exclude Keyword Type',
    key: 'excludeKeywordType',
  },
  {
    label: 'Excluded Keywords',
    key: 'excludedKeywords',
  },
  {
    label: 'HTML Content',
    key: 'htmlContent',
  },
  {
    label: 'Impression URL',
    key: 'impressionUrl',
  },
  {
    label: 'Keyword Type',
    key: 'keywordType',
  },
  {
    label: 'Keywords',
    key: 'keywords',
  },
  {
    label: 'Match Dates',
    key: 'matchDates',
  },
  {
    label: 'Muted',
    key: 'muted',
  },
  {
    label: 'Product ID',
    key: 'productId',
  },
  {
    label: 'Product ID List',
    key: 'productIdList',
  },
  {
    label: 'Products Required',
    key: 'productsRequired',
  },
  {
    label: 'Page Categories',
    key: 'pageCategories',
  },
  {
    label: 'Show Products',
    key: 'showProducts',
  },
  {
    label: 'Skip Allowed',
    key: 'skipAllowed',
  },
  {
    label: 'Skip Time',
    key: 'skipTime',
  },
  {
    label: 'Start Date',
    key: 'startDate',
  },
  {
    label: 'Subtitle URL',
    key: 'subtitleUrl',
  },
  {
    label: 'Template Content',
    key: 'templateContent',
  },
  {
    label: 'Template ID',
    key: 'templateId',
  },
  {
    label: 'Template Name',
    key: 'templateName',
  },
  {
    label: 'Variable',
    key: 'variable',
  },
];

export const AccountTabs = {
  GLOBAL: 'Global Settings',
  BRANDING: 'Branding',
  PAGE: 'Page Category',
};

export const AD_ITEM_AUTO_APPROVAL_KEYS = {
  CONFIGURATION: [
    { label: 'Ad Size', key: 'adSize' },
    { label: 'Ad Slots', key: 'adSlotIds' },
    { label: 'Conquest', key: 'isConquest' },
    { label: 'Custom ID', key: 'customId' },
    { label: 'End Date', key: 'endDate' },
    { label: 'Freq. Cap Flag', key: 'isFreqCapEnabled' },
    { label: 'Freq. Cap/User', key: 'freqCapPerUser' },
    { label: 'Name', key: 'name' },
    { label: 'Pacing Weight', key: 'pacingWeight' },
    { label: 'Page Type', key: 'pageType' },
    { label: 'Placements', key: 'placementIds' },
    { label: 'Platforms', key: 'platformIds' },
    { label: 'Priority', key: 'priority' },
    { label: 'Start Date', key: 'startDate' },
    { label: 'Type', key: 'type' },
  ],
  BUDGET: [
    { label: 'Bid Type', key: 'bidType' },
    { label: 'Budget Type', key: 'budgetType' },
    { label: 'Current Bid Amount', key: 'currentBidAmount' },
    { label: 'Daily Upper Limit', key: 'dailyUpperLimitFlag' },
    { label: 'Daily Upper Limit Value', key: 'dailyUpperLimitAmount' },
    { label: 'Goal Target', key: 'goalTarget' },
    { label: 'Goal Type', key: 'goalType' },
    { label: 'Max Bid Amount', key: 'maxBidAmount' },
    { label: 'Per Day Budget', key: 'perDayBudget' },
    { label: 'Total Budget', key: 'totalBudget' },
    { label: 'Wallet', key: 'walletId' },
    // { label: 'Shared Wallet', key: 'sharedWalletId' },
  ],
  AUDIENCE: [
    { label: 'Audience Cohorts', key: 'cohortList' },
    { label: 'Auto Update Keywords', key: 'autoUpdateKeywords' },
    { label: 'Auto Update Page Category', key: 'autoUpdatePageCategories' },
    { label: 'Demographics', key: 'demographics' },
    { label: 'Excluded Keywords', key: 'excludedKeywords' },
    { label: 'Excluded Keyword Type', key: 'excludeKeywordType' },
    { label: 'Key/Values', key: 'keyValues' },
    { label: 'Keyword Type', key: 'keywordType' },
    { label: 'Keywords', key: 'keywords' },
    { label: 'Page Categories', key: 'pageCategories' },
  ],
};

export const CREATIVE_AUTO_APPROVAL_KEYS_LENGTH = CREATIVE_AUTO_APPROVAL_KEYS.length;

export const AD_ITEM_AUTO_APPROVAL_KEYS_LENGTH = [
  ...AD_ITEM_AUTO_APPROVAL_KEYS.CONFIGURATION,
  ...AD_ITEM_AUTO_APPROVAL_KEYS.BUDGET,
  ...AD_ITEM_AUTO_APPROVAL_KEYS.AUDIENCE,
].length;

interface GetAdvertiserAccessOptionsProps {
  advertiserEligible: boolean;
  isViewOnly?: boolean;
  styles: {
    main_class_active: string;
    main_class_inactive: string;
  };
}

export const getAdvertiserAccessOptions = ({
  advertiserEligible,
  isViewOnly = false,
  styles,
}: GetAdvertiserAccessOptionsProps): any[] => {
  return [
    {
      label: 'Allow access to all Advertisers',
      value: 'true',
      mainClass: advertiserEligible ? styles.main_class_active : styles.main_class_inactive,
      additionalProps: {
        disabled: isViewOnly,
      },
    },
    {
      label: 'Limit access to specific Advertisers',
      value: 'false',
      mainClass: advertiserEligible ? styles.main_class_inactive : styles.main_class_active,
      additionalProps: {
        disabled: isViewOnly,
      },
    },
  ];
};

export const AdItemBudgetKeys = (isDailyUpperLimitEnabled: boolean) =>
  isDailyUpperLimitEnabled
    ? AD_ITEM_AUTO_APPROVAL_KEYS.BUDGET
    : AD_ITEM_AUTO_APPROVAL_KEYS.BUDGET.filter(
        item => !['dailyUpperLimitFlag', 'dailyUpperLimitAmount'].includes(item.key),
      );

export const AccountTabTitle = (tab: string) => {
  switch (tab) {
    case 'page category':
      return {
        title: 'Page Category',
        route: ROUTES.ACCOUNT.PAGE,
      };
      break;
    case 'branding':
      return {
        title: 'Branding',
        route: ROUTES.ACCOUNT.BRANDING,
      };
      break;
    default:
      return {
        title: 'Global Settings',
        route: ROUTES.ACCOUNT.GLOBAL_SETTING,
      };
  }
};
