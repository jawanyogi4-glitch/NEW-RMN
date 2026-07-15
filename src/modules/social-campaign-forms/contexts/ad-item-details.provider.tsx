import React, { PropsWithChildren, useContext, useMemo } from 'react';
import useSWR, { KeyedMutator } from 'swr';
import { FetchResult } from '@apollo/client';
import { GetUnifiedAdItemQuery, UnifiedAdItem } from 'types';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { useCampaignFormQueryHelper } from '../campaign/helper/campaign-progress.helper';

type TAdItemContext = {
  adItem?: UnifiedAdItem;
  refetchAdItem?: KeyedMutator<FetchResult<GetUnifiedAdItemQuery> | undefined>;
  isLoading?: boolean;
};

export const AdItemContext = React.createContext<TAdItemContext>({});

const AdItemDetailsProvider: React.FC<PropsWithChildren> = props => {
  const { children } = props;
  const { adItemId } = useCampaignFormQueryHelper();

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);

  const { data, isLoading, isValidating, mutate } = useSWR({ id: adItemId }, payload =>
    payload.id ? adItemService.getAdItemById({ id: payload.id }, { silent: true }) : undefined,
  );

  return (
    <AdItemContext.Provider
      value={{
        adItem: data?.data?.getUnifiedAdItem as UnifiedAdItem,
        isLoading: isLoading || isValidating,
        refetchAdItem: mutate,
      }}
    >
      {children}
    </AdItemContext.Provider>
  );
};

export const useAdItemDetails = () => useContext(AdItemContext);

export default AdItemDetailsProvider;
