const ADVERTISER_ROUTES = {
  BASE: '/advertisers',
  ADD_ADVERTISER: '/advertisers/add',
  ADD_PARENT_ADVERTISER: '/advertisers/add/parent-company',
  EDIT_ADVERTISER: '/advertisers/edit',
};

const API_ROUTES = {
  ENCRYPTED_DOWNLOAD: '/api/resource/download',
  CHAT_AGENT_GRAPHQL: '/api/chat-agent/chat-graphql',
  CHAT_AGENT_SSE: '/api/chat-agent/chat-sse',
  CHART_AGENT_RESOURCE: '/api/chart-agent',
};

const AUTH_ROUTES = {
  FORGOT_PASSWORD: '/auth/forgot-password',
  RESET_PASSWORD: '/auth/reset-password',
  SET_PASSWORD: '/auth/set-password',
  LOGIN: '/login',
  LOGOUT: '/api/auth/logout',
};

const APPROVAL_REQUEST_ROUTES = {
  BASE: '/change-requests',
  DETAILS: '/change-requests/details',
};

const CAMPAIGN_ROUTES = {
  BASE: '/campaigns',
  ADD: '/campaigns/add-campaign',
  EDIT: '/campaigns/edit-campaign',
  BULK_REQUEST: '/campaigns/bulk-request',
  EXPORT: '/campaigns/export',
  // Top-level route (not nested under /campaigns) so the sidebar's prefix-based
  // active-route matching doesn't also light up On-Site Campaigns (/campaigns).
  MEDIA_PLANS: '/media-plans',
};

const AD_ITEM_ROUTES = {
  BASE: '/campaigns/ad-item',
  ADD: '/campaigns/add-ad-item',
  EDIT: '/campaigns/edit-ad-item',
  VIEW: '/campaigns/view-ad-item',
};

const CREATIVE_ROUTES = {
  BASE: '/creatives',
  ADD_CREATIVE: '/campaigns/add-creative',
  EDIT_CREATIVE: '/campaigns/edit-creative',
  VIEW_CREATIVE: '/campaigns/view-creative',
  ADD_TEMPLATE: '/creatives/add-template',
  EDIT_TEMPLATE: '/creatives/edit-template',
};

const INVENTORY_ROUTES = {
  BASE: '/inventory',
  ADD_AD_UNIT: '/inventory/add/ad-unit',
  ADD_PLACEMENT: '/inventory/add/placement',
  EDIT_AD_UNIT: '/inventory/edit/ad-unit',
  EDIT_PLACEMENT: '/inventory/edit/placement',
};

const REPORT_ROUTES = {
  BASE: '/reporting',
  ADD: '/reporting/add',
  EDIT: '/reporting/edit',
};

const USERS_ROUTES = {
  BASE: '/users',
  ADD: '/users/user/add',
  EDIT: '/users/user',
};

const WALLET_ROUTES = {
  BASE: '/wallet',
  TEAM: '/wallet?tab=Teams',
  ADD_WALLET: '/wallet/add-wallet',
  ADD_TEAM: '/wallet/add-team',
  PAYMENT: '/wallet/credit-card',
  INVOICES: '/wallet/invoices',
  PAYMENT_COMPLETE: '/wallet/credit-card/payment-details',
  OFFSITE_SETUP: '/wallet/offsite-stripe-setup',
};

const AUDIENCE_ROUTES = {
  BASE: '/audience',
  AUDIENCE_ADD: '/audience/segment/add',
  EDIT: '/audience/segment/edit',
  CANVAS: '/audience/audience-canvas',
  AUDIENCE_CANVAS: '/audience/audience-canvas/[id]',
  KEY_VALUES: '/audience?tab=key%2Fvalues',
  KEY_VALUES_ADD: '/audience/key-values/add',
  KEY_VALUES_EDIT: '/audience/key-values/edit',
};

const ACCOUNT_ROUTES = {
  BASE: '/account',
  GLOBAL_SETTINGS: '/account/global-settings',
  BRANDING: '/account/branding',
  PAGE_TYPE_ACL: '/account/page-type-acl',
  OFFSITE_FEES: '/account/offsite-fees',
};

const YIELD = {
  BASE: '/yield',
  CREATE: '/yield/group/create',
  EDIT: '/yield/group/edit',
  DETAILS: '/yield/group',
  GROUP: '/yield/group',
  PARTNER: '/yield/partner',
  SSP: '/yield/ssp',
  SSP_TAB: '/yield/group?tab=ssp',
  SSP_CONFIGURE: '/yield/ssp/configure',
};

export const SOCIAL_CAMPAIGNS_ROUTES = {
  CAMPAIGN_BASE: '/social-campaigns/campaign',
  CAMPAIGN_CREATE: '/social-campaigns/campaign/create',
  CAMPAIGN_EDIT: '/social-campaigns/campaign/edit',
  CAMPAIGN_OFFSITE_EDIT: '/social-campaigns/campaign/offsite-edit',
  AD_ITEM_BASE: '/social-campaigns/ad-item',
  AD_ITEM_CREATE: '/social-campaigns/ad-item/create',
  AD_ITEM_EDIT: '/social-campaigns/ad-item/edit',
  AD_ITEM_OFFSITE_EDIT: '/social-campaigns/ad-item/offsite-edit',
  CREATIVE_BASE: '/social-campaigns/creatives',
  CREATIVE_CREATE: '/social-campaigns/creative/create',
  CREATIVE_EDIT: '/social-campaigns/creative/edit',
  CREATIVE_OFFSITE_EDIT: '/social-campaigns/creative/offsite-edit',
  PUBLISH_CAMPAIGN: '/social-campaigns/campaign/publish',
  BASE: '/social-campaigns',
  SUB_ROUTES: {
    CAMPAIGN: {
      EDIT: '/campaign/edit',
    },
    AD_ITEM: {
      EDIT: '/ad-item/edit',
    },
    CREATIVE: {
      EDIT: '/creative/edit',
    },
  },
};

const ROUTES = {
  ACCOUNT: ACCOUNT_ROUTES,
  APPROVAL_REQUEST: APPROVAL_REQUEST_ROUTES,
  API: API_ROUTES,
  AUTH: AUTH_ROUTES,
  AD_ITEM: AD_ITEM_ROUTES,
  AUDIENCE: AUDIENCE_ROUTES,
  ADVERTISERS: ADVERTISER_ROUTES,
  CAMPAIGN: CAMPAIGN_ROUTES,
  CREATIVE: CREATIVE_ROUTES,
  UNAUTHORIZED: '/401',
  FORBIDDEN: '/403',
  NOT_FOUND: '/404',
  DASHBOARD: '/dashboard',
  SOCIAL_DASHBOARD: '/social-dashboard',
  ENCRYPTED_DOWNLOAD: '/encrypted-download',
  INSIGHTS: '/insights',
  AUDIEX: '/audiex',
  OFFSITE_INTEGRATIONS: '/integrations',
  INVENTORY: INVENTORY_ROUTES,
  REPORT: REPORT_ROUTES,
  USERS: USERS_ROUTES,
  WALLET: WALLET_ROUTES,
  SOCIAL_CAMPAIGNS: SOCIAL_CAMPAIGNS_ROUTES,
  YIELD,
  UMM: '/umm',
};

export default ROUTES;
