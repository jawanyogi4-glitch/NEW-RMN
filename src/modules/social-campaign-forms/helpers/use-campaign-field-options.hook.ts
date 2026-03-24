import { useMemo } from 'react';
import useSWR from 'swr';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

export const useCampaignConfig = (channels: string[] = [], requestedFields: string[] = ['ad_type']) => {
  const configService = useMemo(() => new UnifiedCampaignService(), []);

  const { data: campaignConfig } = useSWR('config-details', () =>
    configService.findOffsiteCampaignConfig({
      channels,
      requestedFields,
    }),
  );

  return { campaignConfig };
};
