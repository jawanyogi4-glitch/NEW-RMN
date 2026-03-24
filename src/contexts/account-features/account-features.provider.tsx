import React, { PropsWithChildren, useMemo } from 'react';
import useAccount from '../account/account-data.hook';
import { useRestrictRoutesBasedOnACL } from './account-features.helper';

type TAccountFeaturesContext = {
  platformScope: {
    onsite: boolean;
    offsite: boolean;
    both?: boolean;
  };
};

export const AccountFeaturesContext = React.createContext<TAccountFeaturesContext>({
  platformScope: {
    onsite: true,
    offsite: true,
  },
});

const AccountFeaturesProvider: React.FC<PropsWithChildren> = ({ children }) => {
  const { account } = useAccount();
  const isOnsiteEnabled = !!account?.features?.platformScope?.onsite;
  const isOffsiteEnabled = !!account?.features?.platformScope?.offsite;

  const contextValue: TAccountFeaturesContext = useMemo(
    () => ({
      platformScope: {
        onsite: isOnsiteEnabled,
        offsite: isOffsiteEnabled,
        both: isOnsiteEnabled && isOffsiteEnabled,
      },
    }),
    [isOnsiteEnabled, isOffsiteEnabled],
  );

  useRestrictRoutesBasedOnACL({ isOnsiteEnabled, isOffsiteEnabled });

  return <AccountFeaturesContext.Provider value={contextValue}>{children}</AccountFeaturesContext.Provider>;
};

export default AccountFeaturesProvider;
