import React, { PropsWithChildren, useContext, useMemo } from 'react';
import useSWR from 'swr';
import { UnifiedAdItem } from 'types';
import { useRouter } from 'next/router';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { useCampaignFormQueryHelper } from '../helper/campaign-progress.helper';

type TAdItemContext = {
  adItem?: UnifiedAdItem;
  isLoading?: boolean;
};

const AdItemContext = React.createContext<TAdItemContext>({});

const AdItemDetailsProvider: React.FC<PropsWithChildren> = props => {
  const { children } = props;
  const { query } = useRouter();
  const { adItemId } = useCampaignFormQueryHelper();
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);

  const { data, isLoading, isValidating } = useSWR(
    { id: adItemId, adAccountId: query?.adAccountId as string },
    payload => (payload.id ? adItemService.getAdItemById({ id: payload.id }, { silent: true }) : undefined),
  );

  return (
    <AdItemContext.Provider
      value={{
        adItem: data?.data?.getUnifiedAdItem as UnifiedAdItem,
        isLoading: isLoading || isValidating,
      }}
    >
      {children}
    </AdItemContext.Provider>
  );
};

export const useAdItemDetails = () => useContext(AdItemContext);

export default AdItemDetailsProvider;
