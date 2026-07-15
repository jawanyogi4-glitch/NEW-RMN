import React from 'react';
import { ChannelCode, UnifiedCampaign } from 'types';
import CampaignOptimisationsTab from '../optimization-tab-v2/campaign-optimisations-tab.component';

interface IOptimizationTabConfiguration {
  campaign?: UnifiedCampaign;
  filteringDSPChannelCode?: ChannelCode;
  campaignStartDate?: string;
  campaignEndDate?: string;
}

const OptimizationTabComponent: React.FC<IOptimizationTabConfiguration> = ({
  campaign,
  filteringDSPChannelCode,
}) => {
  return (
    <CampaignOptimisationsTab campaign={campaign} filteringDSPChannelCode={filteringDSPChannelCode} />
  );
};

export default OptimizationTabComponent;
