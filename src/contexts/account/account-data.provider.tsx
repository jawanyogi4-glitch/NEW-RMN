import React, { PropsWithChildren, useMemo } from 'react';
import { Account, Maybe } from 'types';
import { getCookie } from 'cookies-next';
import { ACCOUNT_ID_COOKIE } from '@/common/constants';
import useUser from '../user-data/user-data.hook';
import AccountFeaturesProvider from '../account-features/account-features.provider';

type TAccountContext = {
  account?: Maybe<Account>;
  timeZone: string;
};

export const AccountDataContext = React.createContext<TAccountContext>({
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
});

const AccountDataProvider: React.FC<PropsWithChildren<any>> = ({ children }) => {
  const { user, isLoading: isLoadingUser, isLoadingPermission } = useUser();

  const accountId = getCookie(ACCOUNT_ID_COOKIE) || user?.accountId;

  const account = user?.allowedAccounts?.find(item => item?.id === accountId);

  const timeZoneName = user?.timeZoneName ?? account?.timeZoneName ?? Intl.DateTimeFormat().resolvedOptions().timeZone;

  const contextValue: TAccountContext = useMemo(
    () => ({
      account,
      timeZone: timeZoneName,
    }),
    [account, timeZoneName],
  );

  if (isLoadingUser || isLoadingPermission) {
    return null;
  }

  return (
    <AccountDataContext.Provider value={contextValue}>
      <AccountFeaturesProvider>{children}</AccountFeaturesProvider>
    </AccountDataContext.Provider>
  );
};

export default AccountDataProvider;
