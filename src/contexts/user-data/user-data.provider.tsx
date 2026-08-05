import React, { useMemo } from 'react';
import useSWR from 'swr';
import { AccessLevel, User, UserType } from 'types';
import { getCookie, setCookie } from 'cookies-next';
import UsersService from '@/services/users/users.service';
import { convertArrayToObject, cookiesOptions } from '@/common/helpers';
import { UserPermissionType } from '@/types/users';
import { ACCOUNT_ID_COOKIE } from '@/common/constants';

export type TUserContext = {
  user?: User;
  isLoading: boolean;
  isLoadingPermission?: boolean;
  permission?: UserPermissionType;
  isAdvertiser?: boolean;
  isPublisher?: boolean;
  refetchUser: () => Promise<void>;
  refetchPermissions: () => Promise<void>;
};

export const UserDataContext = React.createContext<TUserContext>({
  isLoading: false,
  refetchUser: async () => {},
  refetchPermissions: async () => {},
});

const UserDataProvider = ({ children }: any) => {
  const userService = useMemo(() => new UsersService(), []);

  const {
    data: userData,
    isLoading,
    isValidating,
    mutate: mutateUser,
  } = useSWR('getLoggedInUser', () => userService.getCurrentUser(), {
    onSuccess: response => {
      if (!getCookie(ACCOUNT_ID_COOKIE)) {
        setCookie(ACCOUNT_ID_COOKIE, response.accountId, cookiesOptions);
      }
    },
  });

  const {
    data: userDataAdvance,
    mutate: mutatePermissions,
    isLoading: isLoadingPermission,
    isValidating: isValidatingPermission,
  } = useSWR({ key: 'UserAdvancedById', ...userData }, () =>
    userData?.id ? userService.getPermissionByUserId(userData?.id) : null,
  );

  const refetchPermissions = async () => {
    await mutatePermissions();
  };

  const refetchUser = async () => {
    await mutateUser();
    await mutatePermissions();
  };

  const ROLE_MAP = convertArrayToObject(userDataAdvance as any);

  const contextValue: TUserContext = useMemo(
    () =>
      userData
        ? {
            user: {
              ...userData,
              permission: userDataAdvance,
            },
            permission: {
              ACCOUNT_SETUP: {
                viewAccess: ROLE_MAP.ACCOUNT_SETUP === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.ACCOUNT_SETUP === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.ACCOUNT_SETUP === AccessLevel.NoAccess,
              },
              ADVERTISER_MANAGEMENT: {
                viewAccess: ROLE_MAP.ADVERTISER_MANAGEMENT === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.ADVERTISER_MANAGEMENT === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.ADVERTISER_MANAGEMENT === AccessLevel.NoAccess,
              },
              AD_INVENTORY_PLACEMENTS: {
                viewAccess: ROLE_MAP.AD_INVENTORY_PLACEMENTS === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.AD_INVENTORY_PLACEMENTS === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.AD_INVENTORY_PLACEMENTS === AccessLevel.NoAccess,
              },
              ALL_ADVERTISER_CAMPAIGNS: {
                viewAccess: ROLE_MAP.ALL_ADVERTISER_CAMPAIGNS === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.ALL_ADVERTISER_CAMPAIGNS === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.ALL_ADVERTISER_CAMPAIGNS === AccessLevel.NoAccess,
              },
              ALL_PUBLISHER_CAMPAIGNS: {
                viewAccess: ROLE_MAP.ALL_PUBLISHER_CAMPAIGNS === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.ALL_PUBLISHER_CAMPAIGNS === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.ALL_PUBLISHER_CAMPAIGNS === AccessLevel.NoAccess,
              },
              APPROVAL_REQUESTS: {
                viewAccess: ROLE_MAP.APPROVAL_REQUESTS === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.APPROVAL_REQUESTS === AccessLevel.AllRequests,
                noAccess: ROLE_MAP.APPROVAL_REQUESTS === AccessLevel.NoAccess,
              },
              AUDIENCE_KEYS_VALUES: {
                viewAccess: ROLE_MAP.AUDIENCE_KEYS_VALUES === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.AUDIENCE_KEYS_VALUES === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.AUDIENCE_KEYS_VALUES === AccessLevel.NoAccess,
              },
              CREATIVE_TEMPLATE: {
                viewAccess: ROLE_MAP.CREATIVE_TEMPLATE === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.CREATIVE_TEMPLATE === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.CREATIVE_TEMPLATE === AccessLevel.NoAccess,
              },
              REPORT_GENERATION: {
                viewAccess: ROLE_MAP.REPORT_GENERATION === AccessLevel.ViewAccess,
                campaignLevel: ROLE_MAP.REPORT_GENERATION === AccessLevel.CampaignLevel,
                comprehensiveAccess: ROLE_MAP.REPORT_GENERATION === AccessLevel.ComprehensiveAccess,
                fullAccess: ROLE_MAP.REPORT_GENERATION === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.REPORT_GENERATION === AccessLevel.NoAccess,
              },
              USER_MANAGEMENT: {
                viewAccess: ROLE_MAP.USER_MANAGEMENT === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.USER_MANAGEMENT === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.USER_MANAGEMENT === AccessLevel.NoAccess,
              },
              WALLET: {
                fullAccess: ROLE_MAP.WALLET === AccessLevel.FullAccess,
                manageWallet: ROLE_MAP.WALLET === AccessLevel.ManageWallet,
                viewAccess: ROLE_MAP.WALLET === AccessLevel.ViewAccess,
                noAccess: ROLE_MAP.WALLET === AccessLevel.NoAccess,
              },
              INSIGHT_DASHBOARD: {
                viewAccess: ROLE_MAP.INSIGHT_DASHBOARD === AccessLevel.ViewAccess,
                noAccess: ROLE_MAP.INSIGHT_DASHBOARD === AccessLevel.NoAccess,
              },
              PUBLIC_API_ACCESS: {
                viewAccess: ROLE_MAP.PUBLIC_API_ACCESS === AccessLevel.ViewAccess,
                noAccess: ROLE_MAP.PUBLIC_API_ACCESS === AccessLevel.NoAccess,
                fullAccess: ROLE_MAP.PUBLIC_API_ACCESS === AccessLevel.FullAccess,
              },
              YIELD: {
                viewAccess: ROLE_MAP.YIELD_MANAGEMENT === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.YIELD_MANAGEMENT === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.YIELD_MANAGEMENT === AccessLevel.NoAccess,
              },
              OFFSITE_INTEGRATIONS: {
                fullAccess: ROLE_MAP.OFFSITE_INTEGRATIONS === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.OFFSITE_INTEGRATIONS === AccessLevel.NoAccess,
              },
              OFFSITE_CAMPAIGNS: {
                fullAccess: ROLE_MAP.OFFSITE_CAMPAIGNS === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.OFFSITE_CAMPAIGNS === AccessLevel.NoAccess,
              },
              OFFSITE_FEE: {
                viewAccess: ROLE_MAP.OFFSITE_FEE === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.OFFSITE_FEE === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.OFFSITE_FEE === AccessLevel.NoAccess,
              },
              OFFSITE_BILLING: {
                viewAccess: ROLE_MAP.OFFSITE_BILLING === AccessLevel.ViewAccess,
                fullAccess: ROLE_MAP.OFFSITE_BILLING === AccessLevel.FullAccess,
                noAccess: ROLE_MAP.OFFSITE_BILLING === AccessLevel.NoAccess,
              },
            },
            isAdvertiser: userData.userType === UserType.Advertiser,
            isPublisher: userData.userType === UserType.Publisher,
            isLoading: isLoading || isValidating,
            isLoadingPermission: isLoadingPermission || isValidatingPermission,
            refetchUser,
            refetchPermissions,
          }
        : { isLoading, refetchUser, refetchPermissions },
    [userData, isLoading, isValidating, isLoadingPermission, isValidatingPermission, ROLE_MAP],
  );

  return <UserDataContext.Provider value={contextValue}>{children}</UserDataContext.Provider>;
};

export default UserDataProvider;
