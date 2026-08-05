import { setCookie } from 'cookies-next';
import { ACL_ROUTES, ONSITE_ONLY_ROUTES, USER_ACL } from '@/common/constants';
import { cookiesOptions } from '@/common/helpers';
import ROUTES from '@/common/routes';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import useUser from '../user-data/user-data.hook';

export const useRestrictRoutesBasedOnACL = ({
  isOnsiteEnabled,
  isOffsiteEnabled,
}: {
  isOnsiteEnabled: boolean;
  isOffsiteEnabled: boolean;
}) => {
  const { permission, isAdvertiser } = useUser();
  const { enableBulkUploadCampaign } = useFeatureFlag();

  const noAccessRoutes: string[] = [];

  if (permission) {
    if (permission.ACCOUNT_SETUP?.noAccess) {
      noAccessRoutes.push(ROUTES.ACCOUNT.GLOBAL_SETTINGS);
      noAccessRoutes.push(ROUTES.ACCOUNT.BRANDING);
      noAccessRoutes.push(ROUTES.ACCOUNT.PAGE_TYPE_ACL);
    }
    if (permission.ADVERTISER_MANAGEMENT?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.ADVERTISER_MANAGEMENT);
    }
    if (permission.AD_INVENTORY_PLACEMENTS?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.AD_INVENTORY_PLACEMENTS);
    }
    if (permission.AUDIENCE_KEYS_VALUES?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.AUDIENCE_KEYS_VALUES);
    }
    if (permission.APPROVAL_REQUESTS?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.APPROVAL_REQUESTS);
    }
    if (permission.INSIGHT_DASHBOARD?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.INSIGHT_DASHBOARD);
    }
    if (permission.REPORT_GENERATION?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.REPORT_GENERATION);
    }
    if (permission.USER_MANAGEMENT?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.USER_MANAGEMENT);
    }
    if (permission.WALLET?.noAccess) {
      noAccessRoutes.push(ACL_ROUTES.WALLET);
    }
  }

  if (!enableBulkUploadCampaign) {
    noAccessRoutes.push(ROUTES.CAMPAIGN.EXPORT);
    noAccessRoutes.push(ROUTES.CAMPAIGN.BULK_REQUEST);
  }

  // Check campaign routes
  if (
    (permission?.ALL_ADVERTISER_CAMPAIGNS?.noAccess && permission?.ALL_PUBLISHER_CAMPAIGNS?.noAccess) ||
    !isOnsiteEnabled
  ) {
    noAccessRoutes.push(ROUTES.CAMPAIGN.BASE);
    if (!isOffsiteEnabled || permission?.CREATIVE_TEMPLATE.noAccess) {
      noAccessRoutes.push(ROUTES.CREATIVE.BASE);
    }
  }

  // Check yield management routes
  if (permission?.YIELD?.noAccess || !isOnsiteEnabled) {
    noAccessRoutes.push(ROUTES.YIELD.BASE);
  }

  // Check offsite integrations
  if (permission?.OFFSITE_INTEGRATIONS?.noAccess || !isOffsiteEnabled) {
    noAccessRoutes.push(ROUTES.OFFSITE_INTEGRATIONS);
  }

  // Check offsite campaigns
  if (permission?.OFFSITE_CAMPAIGNS?.noAccess || !isOffsiteEnabled) {
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.BASE);
  }

  if (permission?.OFFSITE_FEE?.noAccess) {
    noAccessRoutes.push(ROUTES.ACCOUNT.OFFSITE_FEES);
  }

  // Block create/edit routes if user doesn't have FULL_ACCESS, COMPREHENSIVE_ACCESS, ALL_REQUESTS, or MANAGE_WALLET

  if (!permission?.ALL_ADVERTISER_CAMPAIGNS?.fullAccess && !permission?.ALL_PUBLISHER_CAMPAIGNS?.fullAccess) {
    noAccessRoutes.push(ROUTES.CAMPAIGN.ADD);
    noAccessRoutes.push(ROUTES.CAMPAIGN.EDIT);
  }

  if (!permission?.ALL_ADVERTISER_CAMPAIGNS?.fullAccess && !permission?.ALL_PUBLISHER_CAMPAIGNS?.fullAccess) {
    noAccessRoutes.push(ROUTES.AD_ITEM.ADD);
    noAccessRoutes.push(ROUTES.AD_ITEM.EDIT);
  }

  // Creative create/edit routes - require FULL_ACCESS
  if (!permission?.ALL_ADVERTISER_CAMPAIGNS?.fullAccess && !permission?.ALL_PUBLISHER_CAMPAIGNS?.fullAccess) {
    noAccessRoutes.push(ROUTES.CREATIVE.ADD_CREATIVE);
    noAccessRoutes.push(ROUTES.CREATIVE.EDIT_CREATIVE);
  }

  if (!permission?.CREATIVE_TEMPLATE.fullAccess) {
    noAccessRoutes.push(ROUTES.CREATIVE.ADD_TEMPLATE);
    noAccessRoutes.push(ROUTES.CREATIVE.EDIT_TEMPLATE);
  }

  // Inventory create/edit routes - require FULL_ACCESS
  if (!permission?.AD_INVENTORY_PLACEMENTS?.fullAccess) {
    noAccessRoutes.push(ROUTES.INVENTORY.ADD_AD_UNIT);
    noAccessRoutes.push(ROUTES.INVENTORY.ADD_PLACEMENT);
    noAccessRoutes.push(ROUTES.INVENTORY.EDIT_AD_UNIT);
    noAccessRoutes.push(ROUTES.INVENTORY.EDIT_PLACEMENT);
  }

  // Advertiser create/edit routes - require FULL_ACCESS
  if (!permission?.ADVERTISER_MANAGEMENT?.fullAccess) {
    noAccessRoutes.push(ROUTES.ADVERTISERS.ADD_ADVERTISER);
    noAccessRoutes.push(ROUTES.ADVERTISERS.ADD_PARENT_ADVERTISER);
    noAccessRoutes.push(ROUTES.ADVERTISERS.EDIT_ADVERTISER);
  }

  // Audience create/edit routes - require FULL_ACCESS
  if (!permission?.AUDIENCE_KEYS_VALUES?.fullAccess) {
    noAccessRoutes.push(ROUTES.AUDIENCE.AUDIENCE_ADD);
    noAccessRoutes.push(ROUTES.AUDIENCE.EDIT);
    noAccessRoutes.push(ROUTES.AUDIENCE.KEY_VALUES_ADD);
    noAccessRoutes.push(ROUTES.AUDIENCE.KEY_VALUES_EDIT);
  }

  // Report create/edit routes - require COMPREHENSIVE_ACCESS or FULL_ACCESS
  if (
    !permission?.REPORT_GENERATION?.campaignLevel &&
    !permission?.REPORT_GENERATION?.comprehensiveAccess &&
    !permission?.REPORT_GENERATION?.fullAccess
  ) {
    noAccessRoutes.push(ROUTES.REPORT.ADD);
    noAccessRoutes.push(ROUTES.REPORT.EDIT);
  }

  // User create/edit routes - require FULL_ACCESS
  if (!permission?.USER_MANAGEMENT?.fullAccess) {
    noAccessRoutes.push(ROUTES.USERS.ADD);
  }

  // Wallet create/edit routes - require MANAGE_WALLET
  if (!permission?.WALLET?.manageWallet && !permission?.WALLET?.fullAccess) {
    noAccessRoutes.push(ROUTES.WALLET.ADD_WALLET);
    noAccessRoutes.push(ROUTES.WALLET.ADD_TEAM);
  }

  // Yield create/edit routes - require FULL_ACCESS
  if (!permission?.YIELD?.fullAccess) {
    noAccessRoutes.push(ROUTES.YIELD.CREATE);
    noAccessRoutes.push(ROUTES.YIELD.EDIT);
    noAccessRoutes.push(ROUTES.YIELD.SSP_CONFIGURE);
  }

  // Social Campaign create/edit routes - require FULL_ACCESS
  if (!permission?.OFFSITE_CAMPAIGNS?.fullAccess) {
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_CREATE);
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.CAMPAIGN_EDIT);
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_CREATE);
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.AD_ITEM_EDIT);
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_CREATE);
    noAccessRoutes.push(ROUTES.SOCIAL_CAMPAIGNS.CREATIVE_EDIT);
  }

  // Block view-only access to yield create/edit (user only has viewAccess)
  if (permission?.YIELD?.viewAccess && !permission?.YIELD?.fullAccess) {
    noAccessRoutes.push(ROUTES.YIELD.SSP_CONFIGURE);
    noAccessRoutes.push(ROUTES.YIELD.EDIT);
    noAccessRoutes.push(ROUTES.YIELD.CREATE);
  }

  if (isAdvertiser) {
    noAccessRoutes.push(ROUTES.ACCOUNT.BASE);
  }

  if (!isOnsiteEnabled) {
    ONSITE_ONLY_ROUTES.forEach(item => {
      if (!noAccessRoutes.includes(item)) {
        noAccessRoutes.push(item);
      }
    });
  }

  setCookie(USER_ACL, noAccessRoutes, cookiesOptions);
};
