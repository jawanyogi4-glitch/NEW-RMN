import React, { PropsWithChildren, useMemo } from 'react';
import { FetchResult } from '@apollo/client';
import useSWR, { KeyedMutator } from 'swr';
import { UnreadNotificationQuery } from 'types';
import NotificationService from '@/services/notification/notification.service';
import { isMobileView } from '@/lib/material-ui';
import useAccount from '../account/account-data.hook';
import useAccountFeatures from '../account-features/account-features.hook';

type TNotificationContext = {
  notificationCount: Partial<number>;
  isLoading: boolean;
  refetchNotificationCount: KeyedMutator<FetchResult<UnreadNotificationQuery> | undefined>;
};

export const NotificationCountContext = React.createContext<TNotificationContext>({
  notificationCount: 0,
  isLoading: false,
  refetchNotificationCount: async () => undefined,
});

const NotificationCountProvider: React.FC<PropsWithChildren<any>> = ({ children }) => {
  const notificationService = useMemo(() => new NotificationService(), []);
  const { account } = useAccount();
  const { platformScope } = useAccountFeatures();
  const isMobile = isMobileView();

  const { data, mutate, isLoading } = useSWR(
    platformScope.onsite ? { key: 'getNotifications', id: account?.id, isMobile } : null,
    payload =>
      !payload.isMobile
        ? notificationService.getUnreadNotifications(
            {
              filters: {
                readStatus: false,
              },
            },
            {
              silent: true,
            },
          )
        : undefined,
  );

  const contextValue: TNotificationContext = useMemo(
    () => ({
      isLoading: isLoading,
      notificationCount: data?.data?.notifications.totalCount ?? 0,
      refetchNotificationCount: mutate,
    }),
    [isLoading, data, mutate],
  );

  return <NotificationCountContext.Provider value={contextValue}>{children}</NotificationCountContext.Provider>;
};

export default NotificationCountProvider;
