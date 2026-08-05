import {
  AccessLevel,
  SlotType,
  AdItemType,
  TemplateSize,
  GoalType,
  ActivityType,
  StatusType,
  WarningType,
  WalletHistoryType,
  KeywordType,
  EnumDealType,
} from 'types';

import GoogleIcon from '@/assets/images/google.svg';
import FacebookIcon from '@/assets/images/facebook.svg';
import SnowflakeLogo from '@/assets/images/snowflake.png';
import ROUTES from './routes';
import environments from './environments';
import { toTitleCase } from './utils';

export enum ENVIRONMENTS {
  LOCAL = 'local',
  DEV = 'development',
  QA = 'qa',
  STAGE = 'stage',
  PRODUCTION = 'production',
}

export enum AGENT {
  WEB = 'web',
  MOBILE = 'mobile',
}

export enum EnumIdentityType {
  USER_ID = 'USER_ID',
  BUYER_UID = 'BUYER_UID',
  EMAIL = 'EMAIL',
  PHONE_NUMBER = 'PHONE_NUMBER',
  LIVERAMP = 'LIVERAMP',
  DEVICE_ID = 'DEVICE_ID',
  CARTER_ID = 'CARTER_ID',
}

export enum USER_ROLE {
  ADMIN = 'SUPER_USER',
  CUSTOM_USER = 'CUSTOM_USER',
  SUPER_USER = 'SUPER_USER',
  BASIC_USER = 'BASIC_USER',
}

export const READABLE_USER_ROLE: Record<string, string> = {
  [USER_ROLE.SUPER_USER]: 'Admin',
  [USER_ROLE.BASIC_USER]: 'Standard User',
  [USER_ROLE.CUSTOM_USER]: 'Custom User',
};

export const ADVERTISER_ROLES: Record<string, string> = {
  [USER_ROLE.SUPER_USER]: 'Admin',
  [USER_ROLE.CUSTOM_USER]: 'Custom User',
};

export const PUBLISHER_ROLES: Record<string, string> = {
  [USER_ROLE.ADMIN]: 'Admin',
  [USER_ROLE.CUSTOM_USER]: 'Custom User',
  [USER_ROLE.BASIC_USER]: 'Standard User',
};

export const CHARACTER_LIMIT = {
  inputMax: 'can not exceed 256 characters',
  textAreaMax: 'can not exceed 1000 characters',
};

export const REQUIRED_AD_ITEM_LABELS: Record<string, string> = {
  name: 'Ad Item Name',
  startDate: 'Start Date',
  endDate: 'End Date',
  platformIds: 'Platform',
  pageType: 'Page Type',
  adSize: 'Creative Size',
  priority: 'Priority',
  pacingWeight: 'Ad Pacing',
  freqCapPerUser: 'Frequency Per User',
  adSlotIds: 'Ad Unit/Placement',
};

export const UNIFIED_AD_ITEM_LABELS: Record<string, string> = {
  freqCap: 'Frequency Cap',
};

export const REQUIRED_BUDGET_LABELS: Record<string, string> = {
  wallet: 'Wallet',
  goalType: 'Bidding Strategy',
  budgetType: 'Budget Type',
  totalBudget: 'Ad Item Budget',
  perDayBudget: 'Ad Item Budget',
  dailyUpperLimitAmount: 'Daily Spend Target',
  bidType: 'Bid Type',
  goalTarget: 'Goal Bid',
  maxBidAmount: 'Max Bid',
  sharedWallet: 'Shared Wallet',
};

export const REQUIRED_TARGETING_LABELS: Record<string, string> = {
  keyValues: 'Key/Value Targeting',
};

export const EMAIL_PATTERN = /^[\w._%+-]+@[\w.-]+\.[a-zA-Z]{2,}$/;

export enum OpenChannelCode {
  CarterDsp = 'CARTER_DSP',
  TradeDesk = 'TRADE_DESK',
  YahooDsp = 'YAHOO_DSP',
  WalmartOnsite = 'WALMART_ONSITE',
  WalmartOffsite = 'WALMART_OFFSITE',
}

export const channelDisplayNames: Record<OpenChannelCode, string> = {
  [OpenChannelCode.CarterDsp]: 'Carter Supply',
  [OpenChannelCode.TradeDesk]: 'The Trade Desk',
  [OpenChannelCode.YahooDsp]: 'Yahoo',
  [OpenChannelCode.WalmartOnsite]: 'Walmart',
  [OpenChannelCode.WalmartOffsite]: 'Walmart',
};

export const OffsiteDealTypeOptions = [
  {
    value: EnumDealType.OpenAuction,
    label: 'Open Auction',
  },
  {
    value: EnumDealType.Pd,
    label: 'Preferred Deal',
  },
  {
    value: EnumDealType.Pmp,
    label: 'Private Marketplace',
  },
];

export const PASSWORD_PATTERN = {
  hasNumber: /\d/,
  hasLowercase: /[a-z]/,
  hasCapital: /[A-Z]/,
  hasLength: /.{10,}/,
  hasSpecial: /[~`!@#$%^&*()_\-+={}[\]|\\:;"'<,>.?]/,
};

export const FLOAT_PATTERN = /[+-]?([0-9]*[.])?[0-9]+/;

export enum AUTH_PROVIDER {
  authentik = 'authentik',
  auth0 = 'auth0',
  rmn = 'rmn',
}

export const ROUTE_REFS = {
  auth0: {
    login: '/api/auth/login',
    logout: 'api/auth/logout',
    callback: '/api/auth/callback',
    refresh: '/api/auth/refresh',
    me: '/api/auth/me',
  },
  authentik: {
    login: '/api/authentik/login',
    logout: 'api/authentik/logout',
    callback: '/api/authentik/callback',
  },
};

export const AD_UNIT_TABLE_COL = [
  {
    category: 'name',
    label: 'Name',
    key: 'name',
  },
  {
    category: 'platform',
    label: 'Platform',
    key: 'platform',
  },
  {
    category: 'placement',
    label: 'Placement',
    key: 'placement',
  },
  {
    category: 'adType',
    label: 'Ad Type',
    key: 'adType',
  },
  {
    category: 'adSize',
    label: 'Ad Size',
    key: 'adSize',
  },
  {
    category: 'pageType',
    label: 'Page Type',
    key: 'pageType',
  },
  {
    category: 'request',
    label: 'Request',
    key: 'request',
  },
  {
    category: 'impression',
    label: 'Impression',
    key: 'impression',
  },
  {
    category: 'clicks',
    label: 'Clicks',
    key: 'clicks',
  },
];

export const PLACEMENT_TABLE_COL = [
  {
    category: 'adUnit',
    label: 'Ad Unit',
    key: 'adUnit',
  },
  {
    category: 'platform',
    label: 'Platform',
    key: 'platform',
  },
  {
    category: 'adType',
    label: 'Ad Type',
    key: 'adType',
  },
];

export const ADTYPE_FILTER_MENU = {
  category: 'slotType',
  label: 'Ad Type',
  options: [
    { label: 'Display Ad', value: SlotType.Display },
    { label: 'Native Fixed', value: SlotType.NativeFixed },
    { label: 'Native Dynamic', value: SlotType.NativeDynamic },
    { label: 'Product Ad', value: SlotType.Product },
  ],
};

export const PLACEMENT_FILTER_MENU = {
  filter: 'Ad Type',
  subMenu: [
    { label: 'Display Ad', value: SlotType.Display },
    { label: 'Native Fixed', value: SlotType.NativeFixed },
    { label: 'Native Dynamic', value: SlotType.NativeDynamic },
    { label: 'Product Ad', value: SlotType.Product },
  ],
};

export enum OffsiteDeviceType {
  DESKTOP = 'DESKTOP',
  MOBILE = 'MOBILE',
  TAB = 'TABLET',
  CTV = 'CTV',
  // Ctv = 'CTV',
}

export const PLATFORM_DATA = [
  { label: 'All Platforms', value: 'all', id: '0' },
  { label: 'Mobile App', value: '3', id: '1' },
  { label: 'Mobile Website', value: '2', id: '2' },
  { label: 'Website', value: '1', id: '3' },
];
export const SLOT_TYPE_DATA = [
  { id: '1', label: 'Native Fixed', value: SlotType.NativeFixed },
  { id: '2', label: 'Native Dynamic', value: SlotType.NativeDynamic },
  { id: '3', label: 'Product Ad', value: SlotType.Product },
  { id: '4', label: 'Display Ad', value: SlotType.Display },
  { id: '5', label: 'Video Ad', value: SlotType.Video },
];

export const PLATFORM_SUBFILTER_MENU = ['Website', 'Mobile App'];

export const ADTYPE_SUBFILTER_MENU = ['Display Ad', 'Native Fixed', 'Native Dynamic', 'Product Ad'];

export const GRAPHQL_URL = 'http://localhost:8080/graphql';

export const DEFAULT_PAGE_SIZE = 10;
/**
 * 15 min * 60 sec * 1000 ms
 */
export const REFRESH_INTERVAL = 15 * 60 * 1000;

export const ACCESS_TOKEN_COOKIE = 'rmn_token';
export const ID_TOKEN_COOKIE = 'rmn_id_token';
export const NAVIOS_TOKEN_COOKIE = 'navios_access_token';
export const ACCOUNT_ID_COOKIE = 'account_id';
export const USER_ACL = 'user_acl';
export const REDIRECT_URI_COOKIE = 'redirect_uri_cookie';

export const CHAT_AGENT_DRAWER_WIDTH_STORAGE_KEY = 'chat_agent_drawer_width';
export const COOKIES_KEYS = [
  ACCESS_TOKEN_COOKIE,
  ID_TOKEN_COOKIE,
  NAVIOS_TOKEN_COOKIE,
  ACCOUNT_ID_COOKIE,
  USER_ACL,
  REDIRECT_URI_COOKIE,
];

export enum USER_TYPE {
  PUBLISHER = 'publisher',
  ADVERTISER = 'advertiser',
}

export enum PLATFORM {
  ALL_PLATFORM = 'All Platform',
  WEBSITE = 'Website',
  MOBILE_APP = 'Mobile App',
}

export enum SIZE_TYPE {
  NATIVE_FIXED = 'Native Fixed',
  NATIVE_DYNAMIC = 'Native Dynamic',
}

export enum AD_PACING {
  UNIFORM = 'Uniform',
  ASAP = 'As soon as possible',
}

export enum FREQ_PERIOD {
  PER_DAY = 'Per Day',
  PER_MONTH = 'Per Month',
}

export enum BUILD_STRATEGY {
  COST_PER_MILS = 'Cost Per Mils(CPM)',
  COST_PER_CLICK = 'Cost Per Click(CPC)',
}

export enum GOAL_PERIOD {
  TOTAL_IMPRESSION = 'Total Impression',
  PER_MONTH = 'Per Month',
}
export enum PERMISSION_LEVELS {
  FULL_ACCESS = 'View and Edit',
  MANAGE_WALLET = 'Manage Wallet',
  FULL_ACCESS_REPORT = 'Full Access',
  FULL_ACCESS_PUBLIC_KEY = 'Full Access',
  APPROVAL_ACCESS = 'Approval',
  VIEW_ACCESS = 'View Only',
  VIEW_ONLY = 'View Only',
  CAMPAIGN_LEVEL = 'Campaign Level',
  COMPREHENSIVE_ACCESS = 'Comprehensive Level',
  CREATIVE_REQUESTS = 'Creative Requests',
  ALL_LEVELS = 'All Levels',
  NO_ACCESS = 'No Access',
  ALL_REQUESTS = 'All Requests',
}

export enum ADD_ITEM_PRIORITY {
  PUBLISHER_AD = 'Publisher Ad',
  SPONSORED_AD = 'Sponsored Ad',
  IN_HOUSE_AD = 'In House Ad',
  EXCHANGE_AD = 'Exchange Ad',
  STANDARD_AD = 'Standard Ad',
}

export enum PAGE_TYPE {
  HOME = 'Home',
  SEARCH = 'Search',
  PLP = 'PLP',
  PDP = 'PDP',
}

export enum STEP_STATUS {
  ACTIVE = 'active',
  PENDING = 'pending',
  COMPLETED = 'completed',
}

export enum STATUS {
  ACTIVE = 'Active',
  PAUSED = 'Paused',
  INACTIVE = 'Inactive',
  DRAFT = 'Draft',
}

export const PERMISSION_SCOPES: Record<string, AccessLevel> = {
  [PERMISSION_LEVELS.FULL_ACCESS]: AccessLevel.FullAccess,
  [PERMISSION_LEVELS.VIEW_ONLY]: AccessLevel.ViewAccess,
  [PERMISSION_LEVELS.CAMPAIGN_LEVEL]: AccessLevel.CampaignLevel,
  [PERMISSION_LEVELS.CREATIVE_REQUESTS]: AccessLevel.CreativeRequests,
  [PERMISSION_LEVELS.COMPREHENSIVE_ACCESS]: AccessLevel.ComprehensiveAccess,
  [PERMISSION_LEVELS.ALL_LEVELS]: AccessLevel.AllRequests,
  [PERMISSION_LEVELS.NO_ACCESS]: AccessLevel.NoAccess,
  [PERMISSION_LEVELS.ALL_REQUESTS]: AccessLevel.AllRequests,
  [PERMISSION_LEVELS.APPROVAL_ACCESS]: AccessLevel.FullAccess,
  [PERMISSION_LEVELS.MANAGE_WALLET]: AccessLevel.ManageWallet,
  [PERMISSION_LEVELS.FULL_ACCESS_PUBLIC_KEY]: AccessLevel.FullAccess,
};

export const DATE_FORMAT = {
  MMM_DD_YYYY: 'MMM DD, YYYY',
  MMM_DD: 'MMM DD',
  YYYY_MM_DD: 'YYYY/MM/DD',
  YYYYMMDD: 'YYYY-MM-DD',
  MMM_DD_YYYY_HH_MM: 'MMM DD, YYYY | HH:mm',
  MMM_DD_YYYY_HH_MM_DOT: 'MMM DD, YYYY · HH:mm',
  TIME_STAMP: 'MMM_DD_YYYY_HH_mm_ss',
  MM_D_YYYY_H_MM_A: 'MM/D/YYYY h:mm A',
  DEFAULT: 'YYYY-MM-DDTHH:mm:ss',
  DEFAULT_DATE_TIME: 'YYYY-MM-DDTHH:mm:ss',
  RFC3339: 'YYYY-MM-DDTHH:mm:ss[Z]',
  DD_MMM_YYYY: 'DD MMM, YYYY',
  MM_DD_YYYY: 'MM/DD/YYYY',
  HH_MM_A: 'hh:mm A',
  DD_MM_YYYY: 'DD/MM/YYYY',
};

export const WalletMangeActions = [
  {
    label: 'Add Fund to this wallet',
    value: 'ADD',
  },
  // {
  //   label: 'Refund to Advertiser',
  //   value: 'REFUND',
  // }, This is to be hidden for now. Will be implemented later on.
  {
    label: 'Transfer Fund from this wallet',
    value: 'TRANSFER',
  },
];

export const WalletMangeActionsAdvertisers = [
  {
    label: 'Add Fund to this wallet',
    value: 'ADD',
  },
  // {
  //   label: 'Transfer Fund from this wallet',
  //   value: 'TRANSFER',
  // },
];

export const DEFAULT_HTML_EDITOR_VALUE = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body>
    <!-- place your content here -->
</body>
</html>`;

export const API_KEY_COPY_WARNING = `API key generated! Copy and store it securely. Previous keys will expire in 72 hours.`;

export const AD_ITEM_TYPE = {
  [AdItemType.NativeFixed]: 'Native Fixed',
  [AdItemType.NativeDynamic]: 'Native Dynamic',
  [AdItemType.Product]: 'Product Ad',
  [AdItemType.Display]: 'Display Ad',
  [AdItemType.Video]: 'Video Ad',
};

export const AD_ITEM_SIZE = {
  [AdItemType.NativeFixed]: 'Fluid Fixed',
  [AdItemType.NativeDynamic]: 'Fluid Dynamic',
  [AdItemType.Product]: 'Fluid Size',
  [AdItemType.Video]: 'Video Size',
};

export const TEMPLATE_TYPE = {
  [TemplateSize.NativeFixed]: 'Fluid Fixed',
  [TemplateSize.NativeDynamic]: 'Fluid Dynamic',
};

export const BOOLEAN_ENUM = {
  YES: 'Yes',
  NO: 'No',
};

export enum CURRENCY {
  'USA' = '$',
}

export const AD_ITEM_FORM_NOTE = {
  [AdItemType.NativeFixed]:
    'The Native Fixed Ad seamlessly blends with website content to deliver a non-disruptive advertising experience.',
  [AdItemType.NativeDynamic]:
    'The Native Dynamic Ad seamlessly blends with website content to deliver a non-disruptive advertising experience.',
  [AdItemType.Product]: 'A Product Ad refers to promoted products with images and metadata.',
  [AdItemType.Display]: `A Display Ad can be an image or GIF to promote your message on prominent placements.`,
  Sponsored: 'Sponsored Product Ad-Item',
  [AdItemType.Video]: 'A Video ad that can be any video',
};

// All available offsite/social ad types with their display labels
export enum OffsiteAdType {
  DISPLAY = 'DISPLAY',
  VIDEO = 'VIDEO',
  NATIVE = 'NATIVE',
  CTV = 'CTV',
  AUDIO = 'AUDIO',
}

// Mapping from ad type strings to adAssets keys for channel selector icons
export const AD_TYPE_ASSET_MAP: Record<string, string> = {
  [OffsiteAdType.DISPLAY]: 'displayAd',
  [OffsiteAdType.VIDEO]: 'videoAd',
  [OffsiteAdType.NATIVE]: 'nativeFixed',
  [AdItemType.Product]: 'productAd',
  [OffsiteAdType.AUDIO]: 'audioAd',
  [OffsiteAdType.CTV]: 'ctvAd',
};

export const ALL_OFFSITE_AD_TYPES: Array<{ label: string; value: OffsiteAdType }> = [
  { label: 'Display', value: OffsiteAdType.DISPLAY },
  { label: 'Video', value: OffsiteAdType.VIDEO },
  { label: 'Native', value: OffsiteAdType.NATIVE },
  { label: 'CTV', value: OffsiteAdType.CTV },
  { label: 'Audio', value: OffsiteAdType.AUDIO },
];

/** Canonical ad-type order used across channel view and ad-type selection. */
export const OFFSITE_AD_TYPE_ORDER = ALL_OFFSITE_AD_TYPES.map(item => item.value);

export const sortOffsiteAdTypesByCanonicalOrder = (adTypes: string[]): string[] => {
  const orderIndex = new Map(OFFSITE_AD_TYPE_ORDER.map((value, index) => [value.toUpperCase(), index]));
  return [...adTypes].sort((a, b) => {
    const aIndex = orderIndex.get(a.toUpperCase()) ?? Number.MAX_SAFE_INTEGER;
    const bIndex = orderIndex.get(b.toUpperCase()) ?? Number.MAX_SAFE_INTEGER;
    if (aIndex !== bIndex) return aIndex - bIndex;
    return a.localeCompare(b);
  });
};

export const BUDGET_FORM_NOTE = {
  [GoalType.Cpm]: `The ad server will target an average CPM equal to or greater than the goal CPM`,
  [GoalType.Cpc]: `The ad server will target an average CPC equal to or greater than the goal CPC`,
  [GoalType.FlatRate]: `The ad server system will essentially spread budget equally in total delivery time`,
};

export const ACTIVITY_TYPE = {
  [ActivityType.AddAdItem]: 'Add Ad Item',
  [ActivityType.AddCampaign]: 'Add Campaign',
  [ActivityType.AddCreative]: 'Add Creative',
  [ActivityType.EditAdItem]: 'Edit Ad Item',
  [ActivityType.EditCampaign]: 'Edit Campaign',
  [ActivityType.EditCreative]: 'Edit Creative',
  [ActivityType.AddAdvertiser]: 'Add Advertiser',
  [ActivityType.EditAdvertiser]: 'Edit Advertiser',
  [ActivityType.AddUser]: 'Add User',
  [ActivityType.EditUser]: 'Edit User',
  [ActivityType.AddWallet]: 'Add Wallet',
  [ActivityType.EditWallet]: 'Edit Wallet',
};

export const ADVERTISER_STATUS = {
  active: 'ACTIVE',
  disabled: 'INACTIVE',
};

export const ALL_STATUSES = Object.values(StatusType).filter(item => item);

export const WalletHistoryTypeOptions = Object.values(WalletHistoryType).map(item => ({
  label: toTitleCase(item),
  value: item,
}));

export const FallbackRole: any = {
  [USER_ROLE.BASIC_USER]: AccessLevel.ViewAccess,
  // [USER_ROLE.ADMIN]: AccessLevel.FullAccess,
  [USER_ROLE.SUPER_USER]: AccessLevel.FullAccess,
  [USER_ROLE.CUSTOM_USER]: AccessLevel.NoAccess,
};

export const HoverMessages = {
  scheduling: 'Scheduling has ended as all campaigns included in this report were completed',
};

export const ChangeRequestDrawerType = {
  detail: 'details',
  approve: 'approval',
};

export const AdUnitDialog = {
  disableMulti: {
    title: 'Disable Ad Units?',
    message: 'This action will disable the selected ad units and they will not be used to display future ads',
    confirmBtn: 'Yes, disable',
    rejectBtn: 'Cancel',
  },
  disableSingle: {
    title: 'Disable Ad Unit?',
    message: 'This action will disable the ad unit and it will not be used to display future ads.',
    confirmBtn: 'Yes, disable',
    rejectBtn: 'Cancel',
  },
  enableMulti: {
    title: 'Enable Ad Units?',
    message: 'This action will enable the selected ad units.',
    confirmBtn: 'Yes, enable',
    rejectBtn: 'Cancel',
  },
  enableSingle: {
    title: 'Enable Ad Unit?',
    message: 'This action will enable the ad units.',
    confirmBtn: 'Yes, enable',
    rejectBtn: 'Cancel',
  },
};

export enum AdItemUnitType {
  AdSlot = 'ad slot',
  Placement = 'placement',
}

export const AdItemWarnings = {
  [WarningType.NoActiveAdSlot]: 'No Active Ad Slot',
  [WarningType.NoActiveCreative]:
    'Ad Item currently offline since it does not have at least one active Creative. Having an active Creative will automatically make the Ad Item Online',
  [WarningType.NoWalletBalance]: 'Wallet linked with this Ad Item has No balance',
  [WarningType.NoProductAvailable]: 'Creative not delivering as product is not available',
  [WarningType.ProductOutOfStock]: 'Creative not delivering as product is OOS',
  [WarningType.NoWalletLinked]: 'No Wallet linked with this Ad Item',
  [WarningType.PlatformTemplateMismatch]:
    'One or more Creatives might not be delivering. The platform for this Ad Item was changed, so the previously selected template is no longer valid',
};

export const CreativeWarnings = {
  ...AdItemWarnings,
  [WarningType.PlatformTemplateMismatch]: `This creative is offline. It was attached to a template for a platform that's no longer selected in the Ad Item`,
};

export const login_carousel_content = [
  {
    key: 1,
    title: 'Meet Our Publisher Network',
    content: 'Transform your online space and maximize revenue with our revolutionary retail media network software.',
  },
  {
    key: 2,
    title: 'Your One-Stop Solution',
    content:
      'Streamline campaign creation and management process, enabling real-time performance measurement and budget tracking.',
  },
  {
    key: 3,
    title: 'Data-Driven Empowerment',
    content:
      'With robust infrastructures, we fuel advertising, analytics, and retail evolution, empowering businesses to make data-driven decisions.',
  },
];

export const customLocale = {
  back: 'Previous',
  close: 'Finish',
  last: 'Done',
  next: 'Next',
};

export const PROJECT_SCHEDULE_HOURS = [
  {
    value: 3,
    label: '3 Hours',
  },
  {
    value: 6,
    label: '6 Hours',
  },
  {
    value: 12,
    label: '12 Hours',
  },
  {
    value: 24,
    label: '24 Hours',
  },
];

export const OPERATIONS = [
  {
    label: 'Join',
    value: 'UNION',
  },
  {
    label: 'Join All',
    value: 'UNION ALL',
  },
  {
    label: 'Intersect',
    value: 'INTERSECT',
  },
  {
    label: 'Minus',
    value: 'MINUS',
  },
];

export const customNodeTypes = {
  customSource: 'customSource',
  customFilter: 'customFilters',
};

export const nodes = [
  {
    id: '1',
    type: customNodeTypes.customSource,
    position: { x: 50, y: 300 },
    style: {
      width: 250,
    },
    data: {
      source: '',
      sourceTable: '',
      level: 0,
    },
  },
];

export const allComparableOperatorOptions = [
  {
    value: '>',
    label: '>',
  },
  {
    value: '>=',
    label: '>=',
  },
  {
    value: '<',
    label: '<',
  },
  {
    value: '<=',
    label: '<=',
  },
  {
    value: '=',
    label: '=',
  },
  {
    value: '<>',
    label: '<>',
  },
  {
    value: 'like',
    label: '<@',
  },
];

export const branchingLimit = {
  SEGMENT: 35,
  WORKFLOW: 35,
};

export const changeTypes = {
  CONFIRM: 'confirmChanges',
  DISCARD: 'discardChanges',
  NONE: 'none',
};

// initial data of nodes

export const initialNodesData = {
  FILTER: [
    {
      index: 0,
      filters: [
        {
          index: 0,
          operator: null,
          columnName: '',
          condition: '',
          inputValue: '',
          columnType: 'TEXT',
          availableOperator: allComparableOperatorOptions,
        },
      ],
      operator: null,
    },
  ],
};

export const nodeAddedViaTypes = {
  CONTROL_PANE: 'canvasControlPane',
  NODE_MENU: 'nodeMenu',
};

export const nodeTypesHandleEnum: any = {
  filterHandle: 'customFilters',
};

export const pageTypes = {
  SOURCE: 'source',
  DESTINATION: 'destination',
  WORKFLOW: 'workflow',
  SEGMENT: 'segment',
  USERS: 'user',
  INVITES: 'invite',
};

export const sourceFetchType = {
  CHANGED: 'changed',
  UNCHANGED: 'unchanged',
};

export const sourceNodeChangeType = {
  SOURCE: 'source',
  SOURCETABLE: 'sourceTable',
};

// node Types

export const workflowNodeType = {
  filter: 'filterNode',
  source: 'sourceNode',
};

export const canvasLimits = {
  SEGMENT_LEVELS: 3,
  TARGET_NODE_HANDLE_LIMIT: 1,
  OPERATIONS_TARGET_HANDLE_LIMIT: 2,
  SOURCE_NODE_CONNECTION_LIMIT: 1,
  LEVEL_1_FILTER_LIMIT: 1,
  LEVEL_2_FILTER_LIMIT: 1,
  LEVEL_3_FILTER_LIMIT: 0,
};

export const linkingTypes = {
  Source: [
    { id: 1, name: 'Snowflake', value: 'snowflake', icon: SnowflakeLogo },
    { id: 2, name: 'PostgreSQL', value: 'postgres', icon: SnowflakeLogo },
    { id: 3, name: 'MySQL', value: 'mysql', icon: SnowflakeLogo },
    { id: 4, name: 'BigQuery', value: 'bigquery', icon: SnowflakeLogo },
  ],
  Destination: [
    { id: 1, name: 'Snowflake', value: 'snowflake', icon: SnowflakeLogo },
    { id: 2, name: 'PostgreSQL', value: 'postgres', icon: SnowflakeLogo },
    { id: 3, name: 'MySQL', value: 'mysql', icon: SnowflakeLogo },
    { id: 4, name: 'BigQuery', value: 'bigquery', icon: SnowflakeLogo },
    // { id: 4, name: 'google-ads', icon: GoogleAds },
  ],
};

export const unsupportedFieldsByConnections: any = {
  snowflake: ['binary', 'variant', 'object', 'array', 'geography'],
};

export const NUMERIC_ROUNDING_TWO_TOOLTIP =
  'Values are rounded to two decimal places. Hover over a value to see the full number.';

export const NUMERIC_ROUNDING_FIVE_TOOLTIP =
  'Values are rounded to five decimal places. Hover over a value to see the full number.';

export const DYNAMIC_APPROVAL_TOOLTIP = {
  AD_ITEM: 'The ad item uses the previous configuration until approval.',
  CREATIVE: 'The creative uses the previous configuration until approval.',
  APPROVAL: 'The current configuration will remain active until the new changes are approved',
};

export interface UserRolePermission {
  showPublisher: boolean;
  showAdvertiser: boolean;
}

export interface IFirebaseRemoteConfig {
  configs: IAppConfigs;
}
export interface IAppConfigs {
  paymentGateway: {
    creditCardEnabled: boolean;
    paymentGatewayType: 'aci' | 'stripe';
    aci: {
      baseCSS: string;
      baseJS: string;
      overrideCSS: string;
    };
    stripe: {
      stripePublicKey: string;
    };
  };
  termsAndConditionsUrl: string;
  isDailyUpperLimitEnabled?: boolean;
  enableKeywordBroadMatch: boolean;
  pickerMinDate?: string;
  showLookerTab: UserRolePermission & { isCugRolloutAdvertisers: boolean };
  showVideoPerformance: UserRolePermission;
  enableAPIExpose: UserRolePermission;
  enableSharedWallet: UserRolePermission;
  enableSharedWalletAtCampaignLevel: UserRolePermission;
  termsAndConditionCarterSeat: string;
  adAssets?: Partial<{
    nativeFixed: string;
    nativeDynamic: string;
    displayAd: string;
    productAd: string;
    videoAd: string;
    audioAd: string;
    ctvAd: string;
  }>;
  platformsImgAsset: Partial<{
    app: string;
    mweb: string;
    desktop: string;
  }>;
  client?: Partial<{
    name: string;
    website: string;
    supportEmail: string;
    termsAndCondition: string;
    privacyPolicy: string;
    favicon: string;
    appSnapshotImage: string;
    logo: string;
    invertLogo: string;
    tag: string;
    icon: string;
  }>;
  reportMaxDuration?: number;
  enableAutofillTargetingForAdItem?: UserRolePermission;
  enableAutofillTargetingForCreative?: UserRolePermission;
  enableAutofillTargetingFeedback?: UserRolePermission;
  enableCreativeTargeting?: UserRolePermission;
  enableDemographicTargeting?: UserRolePermission;
  enableKeyValuesTargeting?: UserRolePermission;
  enableReleaseNotes?: UserRolePermission;
  showAdItemsInsights?: UserRolePermission;
  enableBulkUploadCampaign?: UserRolePermission;
  enableMediaLibrary?: UserRolePermission;
  enableAdItemEstimates?: UserRolePermission;
  showYieldManagementPermission?: UserRolePermission;
  showTargetingPerformance?: UserRolePermission & { isv2Update?: boolean };
  enableCompanionAds?: boolean;
  enableColumnHiding?: boolean;
  enableSocialCampaign?: UserRolePermission;
  enableOnsiteAudience?: UserRolePermission;
  enableChatAgent?: UserRolePermission;
  releaseNotes?: string;
  targetingPerfNote?: string;
  maintenance?: Partial<{
    enabled: boolean;
    title: string;
    description: string;
  }>;
  enableCarterBidderTemplates?: UserRolePermission;
  enableWalletInvoices?: UserRolePermission;
  enableLedger?: UserRolePermission;
  enableBidMultiplier?: UserRolePermission;
  bidMultiplierConfig?: {
    minMultiplierValue: number;
    maxMultiplierValue: number;
  };
  enableOffsiteWallet?: UserRolePermission;
  enableAudiex?: UserRolePermission;
  enableUmm?: UserRolePermission;
  enableMediaPlansEmbedding?: UserRolePermission;
  loginPageConfig?: {
    primaryTitle: string;
    secondaryTitle: string;
    description: string;
  };
  // Carter media planning workspace embed URL (falls back to env MEDIA_PLANS_EMBED_URL).
  mediaPlansEmbedUrl?: string;
  // UMM (Unified Measurement) embed URL + tenant embedded by the UMM tab iframe.
  ummEmbedUrl?: string;
  ummTenantId?: string;
}

const publicBasePath = environments.BUCKET_URL || `${environments.APP_BASE_URL}${environments.BASE_PATH}`;

export const defaultConfigs: IAppConfigs = {
  paymentGateway: {
    creditCardEnabled: false,
    paymentGatewayType: 'stripe',
    stripe: {
      stripePublicKey: '',
    },
    aci: {
      baseCSS: '',
      baseJS: '',
      overrideCSS: `${publicBasePath}/css/creditstyle.module.css`,
    },
  },
  termsAndConditionsUrl: '',
  showLookerTab: {
    showPublisher: true,
    showAdvertiser: false,
    isCugRolloutAdvertisers: false,
  },
  showVideoPerformance: {
    showPublisher: true,
    showAdvertiser: false,
  },
  isDailyUpperLimitEnabled: false,
  enableKeywordBroadMatch: false,
  termsAndConditionCarterSeat: '',
  adAssets: {
    nativeFixed: `${publicBasePath}/images/native_fixed.png`,
    nativeDynamic: `${publicBasePath}/images/native_dynamic.png`,
    displayAd: `${publicBasePath}/images/display_ad.png`,
    productAd: `${publicBasePath}/images/product_ad.png`,
    videoAd: `${publicBasePath}/images/video_ad.png`,
    audioAd: `${publicBasePath}/images/audio_ad.png`,
    ctvAd: `${publicBasePath}/images/ctv_ad.png`,
  },
  platformsImgAsset: {
    app: `${publicBasePath}/images/platform-app.png`,
    mweb: `${publicBasePath}/images/platform-mweb.png`,
    desktop: `${publicBasePath}/images/platform-web.png`,
  },
  client: {
    name: '',
    website: '',
    supportEmail: '',
    termsAndCondition: '',
    privacyPolicy: '',
    favicon: `${publicBasePath}/favicon.ico`,
    appSnapshotImage: `${publicBasePath}/images/app-snapshot.png`,
    tag: '',
    icon: `${publicBasePath}/icon.png`,
    logo: `${publicBasePath}/logo.png`,
    invertLogo: `${publicBasePath}/logo-inverted.png`,
  },
  enableAPIExpose: {
    showAdvertiser: false,
    showPublisher: false,
  },
  enableSharedWallet: {
    showAdvertiser: true,
    showPublisher: true,
  },
  enableSharedWalletAtCampaignLevel: {
    showAdvertiser: false,
    showPublisher: false,
  },
  enableBulkUploadCampaign: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableMediaLibrary: {
    showAdvertiser: false,
    showPublisher: true,
  },
  reportMaxDuration: 365,
  enableAutofillTargetingForAdItem: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableAutofillTargetingForCreative: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableAutofillTargetingFeedback: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableCreativeTargeting: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableDemographicTargeting: {
    showPublisher: true,
    showAdvertiser: false,
  },
  enableKeyValuesTargeting: {
    showPublisher: true,
    showAdvertiser: false,
  },
  showAdItemsInsights: {
    showPublisher: true,
    showAdvertiser: false,
  },
  showYieldManagementPermission: {
    showPublisher: true,
    showAdvertiser: false,
  },
  showTargetingPerformance: {
    showPublisher: true,
    showAdvertiser: false,
    isv2Update: true,
  },
  enableCompanionAds: false,
  enableColumnHiding: true,
  enableSocialCampaign: {
    showPublisher: true,
    showAdvertiser: true,
  },
  enableOnsiteAudience: {
    showPublisher: true,
    showAdvertiser: true,
  },
  enableReleaseNotes: {
    showAdvertiser: false,
    showPublisher: false,
  },
  enableChatAgent: {
    showAdvertiser: true,
    showPublisher: true,
  },
  releaseNotes: '',
  maintenance: {
    title: 'Under Maintenance',
    description:
      'We are working hard behind the scenes to improve your experience. The site is temporarily unavailable, but we will be back online shortly.',
  },
  enableAdItemEstimates: {
    showPublisher: true,
    showAdvertiser: true,
  },
  enableCarterBidderTemplates: {
    showAdvertiser: true,
    showPublisher: true,
  },
  enableWalletInvoices: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableLedger: {
    showAdvertiser: false,
    showPublisher: true,
  },
  enableBidMultiplier: {
    showAdvertiser: false,
    showPublisher: true,
  },
  bidMultiplierConfig: {
    minMultiplierValue: 0.5,
    maxMultiplierValue: 3,
  },
  enableAudiex: {
    showAdvertiser: true,
    showPublisher: true,
  },
  enableOffsiteWallet: {
    showAdvertiser: false,
    showPublisher: false,
  },
  enableUmm: {
    showAdvertiser: true,
    showPublisher: true,
  },
  enableMediaPlansEmbedding: {
    showAdvertiser: true,
    showPublisher: true,
  },
  mediaPlansEmbedUrl: '',
  ummEmbedUrl: 'https://umm-app.dev.shyftcommerce.com/embed',
  ummTenantId: 'CRT-3DF2-FAB0',
  loginPageConfig: {
    primaryTitle: 'Your unified era',
    secondaryTitle: 'Starts here.',
    description: 'One workspace for every channel, every agent, every signal - orchestrated by Carter.',
  },
};

export const ACL_ROUTES = {
  ACCOUNT_SETUP: ROUTES.ACCOUNT,
  ADVERTISER_MANAGEMENT: ROUTES.ADVERTISERS.BASE,
  AD_INVENTORY_PLACEMENTS: ROUTES.INVENTORY.BASE,
  AUDIENCE_KEYS_VALUES: ROUTES.AUDIENCE.BASE,
  APPROVAL_REQUESTS: ROUTES.APPROVAL_REQUEST.BASE,
  INSIGHT_DASHBOARD: ROUTES.INSIGHTS,
  REPORT_GENERATION: ROUTES.REPORT.BASE,
  USER_MANAGEMENT: ROUTES.USERS.BASE,
  WALLET: ROUTES.WALLET.BASE,
};

export const ONSITE_ONLY_ROUTES = [ROUTES.INVENTORY.BASE, ROUTES.INSIGHTS, ROUTES.APPROVAL_REQUEST.BASE];

export const datePickerView = {
  default: ['year', 'day'],
};

export enum InsightsApprovalType {
  PENDING_SUBMISSION = 'PENDING_SUBMISSION',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  AUTO_APPROVED = 'AUTO_APPROVED',
}

export const brandConfig = {
  google: {
    img: GoogleIcon,
    alt: 'Google logo',
    defaultWidth: 120,
    defaultHeight: 40,
  },
  facebook: {
    alt: 'Facebook logo',
    img: FacebookIcon,
    defaultWidth: 120,
    defaultHeight: 40,
  },
};

export enum KeywordTypeCustom {
  USER_SEARCHED_CATEGORIES = 'USER_SEARCHED_CATEGORIES',
  TARGETED_CATEGORIES = 'TARGETED_CATEGORIES',
  USER_SEARCHED_KEYWORDS = 'USER_SEARCHED_KEYWORDS',
  TARGETED_KEYWORDS = 'TARGETED_KEYWORDS',
}
export const pageCategoryTypeOptions = [
  { label: 'User Searched Categories', value: KeywordTypeCustom.USER_SEARCHED_CATEGORIES, isOnlyPublisher: true },
  { label: 'Targeted Categories', value: KeywordTypeCustom.TARGETED_CATEGORIES, isOnlyPublisher: false },
  { label: 'User Searched Keywords', value: KeywordTypeCustom.USER_SEARCHED_KEYWORDS, isOnlyPublisher: true },
  { label: 'Targeted Keywords', value: KeywordTypeCustom.TARGETED_KEYWORDS, isOnlyPublisher: false },
];

export const keywordMapper = {
  [KeywordTypeCustom.USER_SEARCHED_CATEGORIES]: KeywordType.UserSearched,
  [KeywordTypeCustom.TARGETED_CATEGORIES]: KeywordType.Targeted,
  [KeywordTypeCustom.USER_SEARCHED_KEYWORDS]: KeywordType.UserSearched,
  [KeywordTypeCustom.TARGETED_KEYWORDS]: KeywordType.Targeted,
} as const;

export const AUTO_APPROVAL_HELPER_NOTE =
  'Certain fields may be set by your publisher to update automatically without requiring approval. ' +
  'If you modify these fields, a change request might not be generated, and the updates will sync directly';

export const DSP_CHANNELS: Record<string, string> = {
  META_ADS: 'Meta Ads',
  YAHOO_DSP: 'Yahoo DSP',
  SNAPCHAT: 'Snapchat',
  PINTEREST: 'Pinterest',
  TRADE_DESK: 'Trade Desk',
  TIKTOK: 'TikTok',
  DV360: 'DV360',
  META_FACEBOOK: 'Meta Facebook',
  META_INSTAGRAM: 'Meta Instagram',
  WALMART_OFFSITE: 'Walmart Offsite',
};

export enum PlatformScope {
  OnSite = 'onsite',
  OffSite = 'offsite',
}

export const AI_TOOLTIP_TITLE = {
  PAGE_CATEGORY: 'System generated Page Category',
  KEYWORD: 'System generated Keyword',
};
