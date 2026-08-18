import { AccessLevel, PermissionType, UserType } from 'types';
import { PERMISSION_LEVELS, USER_ROLE } from '@/common/constants';
import type { UserPermissionType } from '@/types/users';

export type PERMISSIONS = {
  [key in PermissionType]?: PERMISSION_LEVELS;
};

export type PermissionRowConfig = {
  label: string;
  permissionType: PermissionType;
  standard: PERMISSION_LEVELS;
  admin: PERMISSION_LEVELS;
  customOptions: PERMISSION_LEVELS[];
};

export type RoleColumnConfig = {
  label: string;
  role: USER_ROLE;
};

export const ROLE_DESCRIPTIONS: Record<USER_ROLE, string> = {
  [USER_ROLE.BASIC_USER]: 'View-only access across most features',
  [USER_ROLE.SUPER_USER]: 'Full access to manage all content and settings',
  [USER_ROLE.CUSTOM_USER]: 'Configure access for each permission individually',
};

export const ROLE_COLUMNS: RoleColumnConfig[] = [
  { label: 'Standard', role: USER_ROLE.BASIC_USER },
  { label: 'Admin', role: USER_ROLE.SUPER_USER },
  { label: 'Custom', role: USER_ROLE.CUSTOM_USER },
];

export const advertiser_permissions: PERMISSIONS = {
  [PermissionType.AllAdvertiserCampaigns]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.ReportGeneration]: PERMISSION_LEVELS.CAMPAIGN_LEVEL,
  [PermissionType.UserManagement]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.Wallet]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.InsightDashboard]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.PublicApiAccess]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteCampaigns]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteFee]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteBilling]: PERMISSION_LEVELS.NO_ACCESS,
};

export const publisher_permissions: PERMISSIONS = {
  [PermissionType.AdInventoryPlacements]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.AudienceKeysValues]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.AllPublisherCampaigns]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.AllAdvertiserCampaigns]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.CreativeTemplate]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.ReportGeneration]: PERMISSION_LEVELS.CAMPAIGN_LEVEL,
  [PermissionType.AdvertiserManagement]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.UserManagement]: PERMISSION_LEVELS.VIEW_ONLY,
  [PermissionType.AccountSetup]: PERMISSION_LEVELS.VIEW_ACCESS,
  [PermissionType.ApprovalRequests]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.Wallet]: PERMISSION_LEVELS.VIEW_ACCESS,
  [PermissionType.InsightDashboard]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.PublicApiAccess]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.YieldManagement]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteIntegrations]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteCampaigns]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteFee]: PERMISSION_LEVELS.NO_ACCESS,
  [PermissionType.OffsiteBilling]: PERMISSION_LEVELS.NO_ACCESS,
};

const STANDARD_VIEW_EDIT_OPTIONS = [
  PERMISSION_LEVELS.NO_ACCESS,
  PERMISSION_LEVELS.VIEW_ONLY,
  PERMISSION_LEVELS.FULL_ACCESS,
];

export const PUBLISHER_PERMISSION_ROWS: PermissionRowConfig[] = [
  {
    label: 'Ad Inventory and Placements',
    permissionType: PermissionType.AdInventoryPlacements,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Audience and Key/values',
    permissionType: PermissionType.AudienceKeysValues,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: "All Publisher's Campaigns",
    permissionType: PermissionType.AllPublisherCampaigns,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: "All Advertiser's Campaigns",
    permissionType: PermissionType.AllAdvertiserCampaigns,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Creative Templates',
    permissionType: PermissionType.CreativeTemplate,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.VIEW_ACCESS],
  },
  {
    label: 'Report Generation',
    permissionType: PermissionType.ReportGeneration,
    standard: PERMISSION_LEVELS.CAMPAIGN_LEVEL,
    admin: PERMISSION_LEVELS.FULL_ACCESS_REPORT,
    customOptions: [
      PERMISSION_LEVELS.NO_ACCESS,
      PERMISSION_LEVELS.CAMPAIGN_LEVEL,
      PERMISSION_LEVELS.FULL_ACCESS_REPORT,
      PERMISSION_LEVELS.COMPREHENSIVE_ACCESS,
    ],
  },
  {
    label: 'Advertisers Management',
    permissionType: PermissionType.AdvertiserManagement,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'User Management',
    permissionType: PermissionType.UserManagement,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Approval Requests',
    permissionType: PermissionType.ApprovalRequests,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.ALL_REQUESTS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.ALL_REQUESTS],
  },
  {
    label: 'Wallets',
    permissionType: PermissionType.Wallet,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.MANAGE_WALLET,
    customOptions: [
      PERMISSION_LEVELS.NO_ACCESS,
      PERMISSION_LEVELS.VIEW_ONLY,
      PERMISSION_LEVELS.MANAGE_WALLET,
      PERMISSION_LEVELS.APPROVAL_ACCESS,
    ],
  },
  {
    label: 'Insights Management',
    permissionType: PermissionType.InsightDashboard,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.VIEW_ONLY,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.VIEW_ONLY],
  },
  {
    label: 'Account Settings',
    permissionType: PermissionType.AccountSetup,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Public API Access',
    permissionType: PermissionType.PublicApiAccess,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.FULL_ACCESS_PUBLIC_KEY],
  },
  {
    label: 'Yield Management',
    permissionType: PermissionType.YieldManagement,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Offsite Integrations',
    permissionType: PermissionType.OffsiteIntegrations,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.FULL_ACCESS],
  },
  {
    label: 'Offsite Campaigns',
    permissionType: PermissionType.OffsiteCampaigns,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.FULL_ACCESS],
  },
  {
    label: 'Fees and Billing',
    permissionType: PermissionType.OffsiteFee,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.VIEW_ONLY,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Fees and Billing (Billing)',
    permissionType: PermissionType.OffsiteBilling,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.VIEW_ONLY,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
];

export const ADVERTISER_PERMISSION_ROWS: PermissionRowConfig[] = [
  {
    label: "All Advertiser's Campaigns",
    permissionType: PermissionType.AllAdvertiserCampaigns,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Report Generation',
    permissionType: PermissionType.ReportGeneration,
    standard: PERMISSION_LEVELS.CAMPAIGN_LEVEL,
    admin: PERMISSION_LEVELS.CAMPAIGN_LEVEL,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.CAMPAIGN_LEVEL],
  },
  {
    label: 'User Management',
    permissionType: PermissionType.UserManagement,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.FULL_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Wallets',
    permissionType: PermissionType.Wallet,
    standard: PERMISSION_LEVELS.VIEW_ONLY,
    admin: PERMISSION_LEVELS.MANAGE_WALLET,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.VIEW_ONLY, PERMISSION_LEVELS.MANAGE_WALLET],
  },
  {
    label: 'Insights Management',
    permissionType: PermissionType.InsightDashboard,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.VIEW_ONLY,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.VIEW_ONLY],
  },
  {
    label: 'Public API Access',
    permissionType: PermissionType.PublicApiAccess,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.FULL_ACCESS_REPORT],
  },
  {
    label: 'Offsite Campaigns',
    permissionType: PermissionType.OffsiteCampaigns,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.FULL_ACCESS],
  },
  {
    label: 'Fees and Billing',
    permissionType: PermissionType.OffsiteFee,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
  {
    label: 'Fees and Billing (Billing)',
    permissionType: PermissionType.OffsiteBilling,
    standard: PERMISSION_LEVELS.NO_ACCESS,
    admin: PERMISSION_LEVELS.NO_ACCESS,
    customOptions: STANDARD_VIEW_EDIT_OPTIONS,
  },
];

export const getDefaultPermissions = (userType: string): PERMISSIONS =>
  userType === UserType.Advertiser ? { ...advertiser_permissions } : { ...publisher_permissions };

export const initPermissions = (userType: string, defaultPermissionsList?: PERMISSIONS): PERMISSIONS => {
  let overridePermissions: PERMISSIONS = getDefaultPermissions(userType);

  if (defaultPermissionsList) {
    Object.keys(overridePermissions).forEach(key => {
      overridePermissions[key as PermissionType] = PERMISSION_LEVELS.NO_ACCESS;
    });
    overridePermissions = {
      ...overridePermissions,
      ...defaultPermissionsList,
    };
    Object.keys(overridePermissions).forEach(key => {
      if (!overridePermissions[key as PermissionType]) {
        overridePermissions[key as PermissionType] = PERMISSION_LEVELS.NO_ACCESS;
      }
    });
  }

  return overridePermissions;
};

export const applyCreativeTemplateSideEffect = (
  permissions: PERMISSIONS,
  key: string,
  option: PERMISSION_LEVELS,
): PERMISSIONS => {
  const next = { ...permissions, [key]: option };

  if (key === PermissionType.AllPublisherCampaigns || key === PermissionType.AllAdvertiserCampaigns) {
    if (option === PERMISSION_LEVELS.NO_ACCESS) {
      next[PermissionType.CreativeTemplate] = PERMISSION_LEVELS.NO_ACCESS;
    } else if (option === PERMISSION_LEVELS.VIEW_ACCESS) {
      next[PermissionType.CreativeTemplate] = PERMISSION_LEVELS.VIEW_ACCESS;
    }
  }

  return next;
};

export const getCreativeTemplateOptions = (
  permissions: PERMISSIONS,
  userPermission?: UserPermissionType,
): PERMISSION_LEVELS[] => {
  const canFullAccess =
    userPermission?.CREATIVE_TEMPLATE?.fullAccess &&
    ((permissions.ALL_PUBLISHER_CAMPAIGNS === PERMISSION_LEVELS.FULL_ACCESS &&
      permissions.ALL_ADVERTISER_CAMPAIGNS === PERMISSION_LEVELS.FULL_ACCESS) ||
      permissions[PermissionType.OffsiteCampaigns] === PERMISSION_LEVELS.FULL_ACCESS);

  if (canFullAccess) {
    return [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.VIEW_ACCESS, PERMISSION_LEVELS.FULL_ACCESS];
  }

  return [PERMISSION_LEVELS.NO_ACCESS, PERMISSION_LEVELS.VIEW_ACCESS];
};

type PermissionFlags = UserPermissionType[keyof UserPermissionType];

const getPermissionFlags = (
  permissionType: PermissionType,
  userPermission?: UserPermissionType,
): PermissionFlags | undefined => {
  if (!userPermission) return undefined;
  if (permissionType === PermissionType.YieldManagement) {
    return userPermission.YIELD;
  }
  return userPermission[permissionType as keyof UserPermissionType];
};

/** Maps logged-in user's access flags to the matching custom-permission label. */
export const getLoggedInPermissionLevel = (
  permissionType: PermissionType,
  userPermission?: UserPermissionType,
): PERMISSION_LEVELS => {
  const perm = getPermissionFlags(permissionType, userPermission);
  if (!perm) return PERMISSION_LEVELS.NO_ACCESS;

  if (permissionType === PermissionType.Wallet) {
    if ('fullAccess' in perm && perm.fullAccess) return PERMISSION_LEVELS.APPROVAL_ACCESS;
    if ('manageWallet' in perm && perm.manageWallet) return PERMISSION_LEVELS.MANAGE_WALLET;
    if ('viewAccess' in perm && perm.viewAccess) return PERMISSION_LEVELS.VIEW_ONLY;
    return PERMISSION_LEVELS.NO_ACCESS;
  }

  if (permissionType === PermissionType.ReportGeneration) {
    if ('comprehensiveAccess' in perm && perm.comprehensiveAccess) return PERMISSION_LEVELS.COMPREHENSIVE_ACCESS;
    if ('fullAccess' in perm && perm.fullAccess) return PERMISSION_LEVELS.FULL_ACCESS_REPORT;
    if ('campaignLevel' in perm && perm.campaignLevel) return PERMISSION_LEVELS.CAMPAIGN_LEVEL;
    if ('viewAccess' in perm && perm.viewAccess) return PERMISSION_LEVELS.VIEW_ONLY;
    return PERMISSION_LEVELS.NO_ACCESS;
  }

  if (permissionType === PermissionType.ApprovalRequests) {
    if ('fullAccess' in perm && perm.fullAccess) return PERMISSION_LEVELS.ALL_REQUESTS;
    return PERMISSION_LEVELS.NO_ACCESS;
  }

  if (permissionType === PermissionType.PublicApiAccess) {
    if ('fullAccess' in perm && perm.fullAccess) return PERMISSION_LEVELS.FULL_ACCESS_PUBLIC_KEY;
    return PERMISSION_LEVELS.NO_ACCESS;
  }

  if ('fullAccess' in perm && perm.fullAccess) return PERMISSION_LEVELS.FULL_ACCESS;
  if ('viewAccess' in perm && perm.viewAccess) return PERMISSION_LEVELS.VIEW_ONLY;
  return PERMISSION_LEVELS.NO_ACCESS;
};

/**
 * Options are ordered low → high (last item is highest).
 * Options above the logged-in user's own level are disabled.
 */
export const getCustomPermissionSelectOptions = (
  options: PERMISSION_LEVELS[],
  permissionType: PermissionType,
  userPermission?: UserPermissionType,
): Array<{ label: PERMISSION_LEVELS; value: PERMISSION_LEVELS; disabled: boolean }> => {
  const loggedInLevel = getLoggedInPermissionLevel(permissionType, userPermission);
  let maxAssignableIndex = options.indexOf(loggedInLevel);

  if (maxAssignableIndex === -1) {
    maxAssignableIndex =
      loggedInLevel === PERMISSION_LEVELS.NO_ACCESS ? 0 : Math.max(options.length - 1, 0);
  }

  return options.map((option, index) => ({
    label: option,
    value: option,
    disabled: index > maxAssignableIndex,
  }));
};

export type PermissionRowFilterFlags = {
  isYieldManagementEnabled: boolean;
  enableAPIExpose: boolean | { showAdvertiser?: boolean; showPublisher?: boolean };
  isAdvertiser: boolean;
  platformScopeOffsite: boolean;
  hasOffsiteCampaignAccess: boolean;
  enableSocialCampaign?: boolean;
  enableOffsiteWallet: boolean;
  hideInsightsForCug: boolean;
};

export const getPermissionRowsForUserType = (userType: string): PermissionRowConfig[] =>
  userType === UserType.Advertiser ? ADVERTISER_PERMISSION_ROWS : PUBLISHER_PERMISSION_ROWS;

export const filterPermissionRows = (
  rows: PermissionRowConfig[],
  flags: PermissionRowFilterFlags,
): PermissionRowConfig[] => {
  const {
    isYieldManagementEnabled,
    enableAPIExpose,
    isAdvertiser,
    platformScopeOffsite,
    hasOffsiteCampaignAccess,
    enableSocialCampaign,
    enableOffsiteWallet,
    hideInsightsForCug,
  } = flags;

  let isApiExposeEnabledForUser = false;
  if (typeof enableAPIExpose === 'boolean') {
    isApiExposeEnabledForUser = enableAPIExpose;
  } else if (isAdvertiser) {
    isApiExposeEnabledForUser = !!enableAPIExpose?.showAdvertiser;
  } else {
    isApiExposeEnabledForUser = !!enableAPIExpose?.showPublisher;
  }

  return rows.filter(row => {
    if (row.label === 'Yield Management' && !isYieldManagementEnabled) {
      return false;
    }

    if (row.label === 'Public API Access' && !isApiExposeEnabledForUser) {
      return false;
    }

    if (row.label === 'Offsite Campaigns' || row.label === 'Offsite Integrations') {
      return platformScopeOffsite && hasOffsiteCampaignAccess && !!enableSocialCampaign;
    }

    if (row.label === 'Fees and Billing' || row.label === 'Fees and Billing (Billing)') {
      return platformScopeOffsite && !!enableOffsiteWallet;
    }

    if (row.label === 'Insights Management' && hideInsightsForCug) {
      return false;
    }

    return true;
  });
};

export const getRoleTestId = (label: string): string | undefined => {
  switch (label) {
    case 'Custom':
      return 'user-custom-role-option';
    case 'Admin':
      return 'user-admin-role-option';
    case 'Standard':
      return 'user-standard-role-option';
    default:
      return undefined;
  }
};

export const DefaultPermForAdminBasic = {
  publisher: {
    standardUser: [
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.AdInventoryPlacements },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.AudienceKeysValues },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.AllPublisherCampaigns },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.AllAdvertiserCampaigns },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.CreativeTemplate },
      { accessLevel: AccessLevel.CampaignLevel, permissionType: PermissionType.ReportGeneration },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.AdvertiserManagement },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.AccountSetup },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.UserManagement },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.ApprovalRequests },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.Wallet },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.InsightDashboard },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.PublicApiAccess },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.YieldManagement },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteIntegrations },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteCampaigns },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteFee },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteBilling },
    ],
    admin: [
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AdInventoryPlacements },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AudienceKeysValues },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AllPublisherCampaigns },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AllAdvertiserCampaigns },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.CreativeTemplate },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.ReportGeneration },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AdvertiserManagement },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AccountSetup },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.UserManagement },
      { accessLevel: AccessLevel.AllRequests, permissionType: PermissionType.ApprovalRequests },
      { accessLevel: AccessLevel.ManageWallet, permissionType: PermissionType.Wallet },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.InsightDashboard },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.PublicApiAccess },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.YieldManagement },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteIntegrations },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteCampaigns },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.OffsiteFee },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.OffsiteBilling },
    ],
  },
  advertiser: {
    standardUser: [
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.AllAdvertiserCampaigns },
      { accessLevel: AccessLevel.CampaignLevel, permissionType: PermissionType.ReportGeneration },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.UserManagement },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.Wallet },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.InsightDashboard },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.PublicApiAccess },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteCampaigns },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteFee },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteBilling },
    ],
    admin: [
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.AllAdvertiserCampaigns },
      { accessLevel: AccessLevel.CampaignLevel, permissionType: PermissionType.ReportGeneration },
      { accessLevel: AccessLevel.FullAccess, permissionType: PermissionType.UserManagement },
      { accessLevel: AccessLevel.ManageWallet, permissionType: PermissionType.Wallet },
      { accessLevel: AccessLevel.ViewAccess, permissionType: PermissionType.InsightDashboard },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.PublicApiAccess },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteCampaigns },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteFee },
      { accessLevel: AccessLevel.NoAccess, permissionType: PermissionType.OffsiteBilling },
    ],
  },
};

export const getRoles = (user: { userType?: string; roleType?: string }) => {
  if (user.userType === UserType.Publisher) {
    if (user.roleType === USER_ROLE.ADMIN) {
      return DefaultPermForAdminBasic.publisher.admin;
    }
    return DefaultPermForAdminBasic.publisher.standardUser;
  }
  if (user.userType === UserType.Advertiser) {
    if (user.roleType === USER_ROLE.ADMIN) {
      return DefaultPermForAdminBasic.advertiser.admin;
    }
    return DefaultPermForAdminBasic.advertiser.standardUser;
  }
  return [];
};
