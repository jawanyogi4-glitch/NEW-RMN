import { useRouter } from 'next/router';
import React, { PropsWithChildren, useContext, useMemo } from 'react';
import useSWR from 'swr';
import { UnifiedCampaign } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

type TCampaignContext = {
  campaign?: UnifiedCampaign;
  isLoading?: boolean;
};

const CampaignContext = React.createContext<TCampaignContext>({});

const SocialCampaignDetailsProvider: React.FC<PropsWithChildren> = props => {
  const { children } = props;
  const router = useRouter();
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);

  const { data, isLoading, isValidating } = useSWR(
    { id: router.query.campaignId, adAccountId: router.query.adAccountId },
    payload =>
      payload.id ? campaignService.getUnifiedCampaignById(payload.id as string, { silent: true }) : undefined,
  );

  return (
    <CampaignContext.Provider
      value={{
        campaign: data?.data?.getUnifiedCampaign as UnifiedCampaign,
        isLoading: isLoading || isValidating,
      }}
    >
      {children}
    </CampaignContext.Provider>
  );
};

export const useCampaignDetails = () => useContext(CampaignContext);

export default SocialCampaignDetailsProvider;
