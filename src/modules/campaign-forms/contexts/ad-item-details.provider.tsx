import React, { PropsWithChildren, useContext, useMemo } from 'react';
import useSWR from 'swr';
import { AdItem } from 'types';
import AdItemService from '@/services/ad-item/ad-item.service';
import { useCampaignFormQueryHelper } from '../helpers/campaign-progress.helper';

type TAdItemContext = {
  adItem?: AdItem;
  isLoading?: boolean;
};

const AdItemContext = React.createContext<TAdItemContext>({});

const AdItemDetailsProvider: React.FC<PropsWithChildren> = props => {
  const { children } = props;
  const { adItemId, activeStep } = useCampaignFormQueryHelper();
  const adItemService = useMemo(() => new AdItemService(), []);

  const { data, isLoading, isValidating } = useSWR({ id: adItemId, activeStep }, payload =>
    payload.id ? adItemService.getAdItemById({ id: payload.id }, { silent: true }) : undefined,
  );

  return (
    <AdItemContext.Provider
      value={{
        adItem: data?.data?.adItemById as AdItem,
        isLoading: isLoading || isValidating,
      }}
    >
      {children}
    </AdItemContext.Provider>
  );
};

export const useAdItemDetails = () => useContext(AdItemContext);

export default AdItemDetailsProvider;
