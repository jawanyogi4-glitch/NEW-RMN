import { useRouter } from 'next/router';
import React, { PropsWithChildren, useContext, useMemo } from 'react';
import useSWR from 'swr';
import { Campaign } from 'types';
import CampaignService from '@/services/campaign/campaign.service';

type TCampaignContext = {
  campaign?: Campaign;
  isLoading?: boolean;
};

const CampaignContext = React.createContext<TCampaignContext>({});

const CampaignDetailsProvider: React.FC<PropsWithChildren> = props => {
  const { children } = props;
  const router = useRouter();
  const campaignService = useMemo(() => new CampaignService(), []);

  const { data, isLoading, isValidating } = useSWR({ id: router.query.campaignId }, payload =>
    payload.id ? campaignService.getCampaignById(payload.id as string, { silent: true }) : undefined,
  );

  return (
    <CampaignContext.Provider
      value={{
        campaign: data?.data?.campaignById as Campaign,
        isLoading: isLoading || isValidating,
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaignDetails = () => useContext(CampaignContext);

export default CampaignDetailsProvider;
