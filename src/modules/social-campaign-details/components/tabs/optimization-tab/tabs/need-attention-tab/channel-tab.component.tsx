import React, { useMemo } from 'react';
import useSWR from 'swr';
import { OffsitePerformanceResponse } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import styles from './need-attention-tab.module.scss';
import ChannelCardTabComponent from './channel-tabs/channel-card.component';
import NeedAttentionSectionComponent from './channel-tabs/need-attention-section.component';
import CampaignAdItemTabComponent from './channel-tabs/campaign-aditem.component';

interface INChanelTabConfiguration {
  socialCampaignId?: string;
  selectedChannel?: string;
  campaignStartDate?: string;
  campaignEndDate?: string;
}

const ChannelTabComponent = ({
  socialCampaignId,
  selectedChannel,
  campaignStartDate,
  campaignEndDate,
}: INChanelTabConfiguration) => {
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const {
    data: networkPerformanceData,
    isLoading: isLoadingPerformance,
    isValidating: isValidatingPerformance,
  } = useSWR(
    {
      key: 'social-campaign-insights-for-campaign-details',
      socialCampaignId,
      selectedChannel,
      campaignStartDate,
      campaignEndDate,
    },
    payload => {
      return payload.campaignStartDate && payload.campaignEndDate
        ? socialCampaignService.getUnifiedCampaignInsights(
            {
              campaignIds: payload.socialCampaignId ? [payload.socialCampaignId] : [],
              startDate: payload.campaignStartDate,
              endDate: payload.campaignEndDate,
              channelType: payload.selectedChannel || null,
            },
            { silent: true },
          )
        : undefined;
    },
  );
  const networkPerformance = networkPerformanceData?.data?.offsiteCampaignInsights;
  const performanceLoading = isLoadingPerformance || isValidatingPerformance;

  return (
    <div className={styles.channel_tab_container}>
      <ChannelCardTabComponent
        networkPerformance={networkPerformance as OffsitePerformanceResponse}
        performanceLoading={performanceLoading}
      />
      <NeedAttentionSectionComponent
        socialCampaignId={socialCampaignId ?? ''}
        selectedChannel={selectedChannel ?? ''}
      />
      <CampaignAdItemTabComponent socialCampaignId={socialCampaignId ?? ''} selectedChannel={selectedChannel ?? ''} />
    </div>
  );
};

export default ChannelTabComponent;
