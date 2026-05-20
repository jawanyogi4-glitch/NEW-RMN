import React, { useMemo, useState } from 'react';
import {
  EnumChannelsOs,
  EnumOffsiteTargetingDimension,
  OffsiteCampaignTargetingPerformanceQueryVariables,
} from 'types';
import useSWR from 'swr';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

type TargetingPerformanceVariables = Omit<OffsiteCampaignTargetingPerformanceQueryVariables, 'campaignIds'> &
  (
    | { campaignIds: Array<string> | string; adItemIds?: never }
    | { adItemIds: Array<string> | string; campaignIds?: never }
  );
type TargetingPerformanceInput = TargetingPerformanceVariables & OffsiteCampaignTargetingPerformanceQueryVariables;
import CommonTabComponent from './common-tab.component';

interface ITargetingPerformanceTabConfiguration {
  socialCampaignAdItemId: string;
  filteringDSPChannelCode?: string | undefined;
  activeFlow: string;
}

const osFilterOptions = Object.values(EnumChannelsOs).map(v => ({ label: v, value: v }));

const BrowserTabComponent = ({
  socialCampaignAdItemId,
  filteringDSPChannelCode,
  activeFlow,
}: ITargetingPerformanceTabConfiguration) => {
  const [selectedCrossChannelFilter, setSelectedCrossChannelFilter] = useState<EnumChannelsOs>(
    osFilterOptions[0].label,
  );
  const [osSearchOption, setOsSearchOption] = useState<EnumChannelsOs>(osFilterOptions[0].value);

  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { data: OsData } = useSWR(
    {
      key: 'os-performance',
      socialCampaignAdItemId,
      filteringDSPChannelCode,
      activeFlow,
    },
    payload => {
      const ids = [payload.socialCampaignAdItemId];
      return socialCampaignService.getOffsiteCampaignTargetingPerformance(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.socialCampaignAdItemId }),
          channelType: payload.filteringDSPChannelCode || null,
          targetingDimensions: [EnumOffsiteTargetingDimension.Os],
          metric: 'IMPRESSIONS',
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  const { data: channelOsData } = useSWR(
    {
      key: 'channel-os-performance',
      socialCampaignAdItemId,
      osSearchOption,
      activeFlow,
    },
    payload => {
      const ids = [payload.socialCampaignAdItemId];
      return socialCampaignService.getOffsiteCampaignTargetingPerformance(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.socialCampaignAdItemId }),
          targetingDimensions: [EnumOffsiteTargetingDimension.ChannelsOs],
          metric: 'IMPRESSIONS',
          search: payload.osSearchOption,
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  const handleTabChange = (value: string) => {
    setSelectedCrossChannelFilter(value as EnumChannelsOs);
    setOsSearchOption(value as EnumChannelsOs);
  };

  return (
    <CommonTabComponent
      leftTitle="OS/ Browser"
      crossChannelFilterOption={osFilterOptions}
      selectedCrossChannelFilter={selectedCrossChannelFilter}
      filteringDSPChannelCode={filteringDSPChannelCode}
      impressionData={OsData?.operatingSystems || []}
      crossChannelData={channelOsData?.channelsOs ?? []}
      handleTabChange={handleTabChange}
    />
  );
};

export default BrowserTabComponent;
