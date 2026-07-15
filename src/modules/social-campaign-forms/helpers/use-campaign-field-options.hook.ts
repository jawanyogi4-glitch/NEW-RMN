import { useMemo } from 'react';
import useSWR from 'swr';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

export const useCampaignConfig = (channels: string[] = [], requestedFields: string[] = ['ad_type']) => {
  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: campaignConfig, isLoading } = useSWR('config-details', () =>
    configService.findOffsiteCampaignConfig({
      channels,
      requestedFields,
      sort: '+rank',
    }),
  );

  return { campaignConfig, isLoading };
};

export const useCampaignObjectives = (channels: string[] = []) => {
  return useCampaignConfig(channels, ['campaign_objective']);
};
