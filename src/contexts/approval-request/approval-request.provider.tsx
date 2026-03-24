import React, { PropsWithChildren, useMemo } from 'react';
import useSWR, { KeyedMutator } from 'swr';
import { ChangeRequestCountQuery } from 'types';
import ChangeRequestService from '@/services/change-request/change-request.service';
import { isMobileView } from '@/lib/material-ui';
import useUser from '../user-data/user-data.hook';
import useAccount from '../account/account-data.hook';
import useAccountFeatures from '../account-features/account-features.hook';

type TApproveRequestCountContext = {
  requestCount: Partial<number>;
  isLoading: boolean;
  refetchRequestCount: KeyedMutator<ChangeRequestCountQuery | undefined>;
};

export const ApprovalRequestCountContext = React.createContext<TApproveRequestCountContext>({
  requestCount: 0,
  isLoading: false,
  refetchRequestCount: async () => undefined,
});

const ApprovalRequestCountProvider: React.FC<PropsWithChildren<any>> = ({ children }) => {
  const changeRequestService = useMemo(() => new ChangeRequestService(), []);
  const isMobile = isMobileView();
  const { account } = useAccount();
  const { platformScope } = useAccountFeatures();

  const { permission } = useUser();
  const hasApprovalRequestAccess = permission?.APPROVAL_REQUESTS.fullAccess || permission?.APPROVAL_REQUESTS.viewAccess;

  const { data, isLoading, mutate } = useSWR(
    platformScope.onsite ? { key: 'changeRequests', id: account?.id, hasApprovalRequestAccess, isMobile } : null,
    payload =>
      payload.hasApprovalRequestAccess && !payload.isMobile
        ? changeRequestService.getChangeRequestCount({ filters: { archived: false } }, { silent: true })
        : undefined,
  );

  const contextValue: TApproveRequestCountContext = useMemo(
    () => ({
      isLoading: isLoading,
      requestCount: data?.changeRequests?.totalCount ?? 0,
      refetchRequestCount: mutate,
    }),
    [isLoading, data, mutate],
  );

  return <ApprovalRequestCountContext.Provider value={contextValue}>{children}</ApprovalRequestCountContext.Provider>;
};

export default ApprovalRequestCountProvider;
