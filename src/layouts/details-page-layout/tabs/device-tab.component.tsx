import React, { useMemo, useState } from 'react';
import { EnumOffsiteTargetingDimension, OffsiteCampaignTargetingPerformanceQueryVariables, EnumChannelsDevice } from 'types';
import useSWR from 'swr';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

type TargetingPerformanceVariables = Omit<OffsiteCampaignTargetingPerformanceQueryVariables, 'campaignIds'> &
  (
    | { campaignIds: Array<string> | string; adItemIds?: never }
    | { adItemIds: Array<string> | string; campaignIds?: never }
  );
type TargetingPerformanceInput = TargetingPerformanceVariables & OffsiteCampaignTargetingPerformanceQueryVariables;
import { toTitleCase } from '@/common/utils';
import CommonTabComponent from './common-tab.component';

interface ITargetingPerformanceTabConfiguration {
  socialCampaignAdItemId: string;
  filteringDSPChannelCode?: string | undefined;
  activeFlow: string;
}

const deviceFilterOptions = Object.entries(EnumChannelsDevice).map(([label, value]) => ({ label, value }));

const DeviceTabComponent = ({
  socialCampaignAdItemId,
  filteringDSPChannelCode,
  activeFlow,
}: ITargetingPerformanceTabConfiguration) => {
  const [selectedCrossChannelFilter, setSelectedCrossChannelFilter] = useState(deviceFilterOptions[0].label);
  const [deviceSearchOption, setDeviceSearchOption] = useState(deviceFilterOptions[0].value);

  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const { data: deviceData } = useSWR(
    {
      key: 'device-performance',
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
          targetingDimensions: [EnumOffsiteTargetingDimension.Device],
          metric: 'IMPRESSIONS',
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  const { data: channelDeviceData } = useSWR(
    {
      key: 'channel-device-performance',
      socialCampaignAdItemId,
      deviceSearchOption,
      activeFlow,
    },
    payload => {
      const ids = [payload.socialCampaignAdItemId];
      return socialCampaignService.getOffsiteCampaignTargetingPerformance(
        {
          ...(payload.activeFlow === 'Campaign' ? { campaignIds: ids } : { adItemId: payload.socialCampaignAdItemId }),
          targetingDimensions: [EnumOffsiteTargetingDimension.ChannelsDevice],
          metric: 'IMPRESSIONS',
          search: payload.deviceSearchOption,
        } as TargetingPerformanceInput,
        { silent: true },
      );
    },
  );

  const handleTabChange = (value: string) => {
    setSelectedCrossChannelFilter(value);
    setDeviceSearchOption(EnumChannelsDevice[value as keyof typeof EnumChannelsDevice] ?? deviceSearchOption);
  };

  return (
    <CommonTabComponent
      leftTitle="Device"
      selectedCrossChannelFilter={selectedCrossChannelFilter}
      crossChannelFilterOption={deviceFilterOptions}
      filteringDSPChannelCode={filteringDSPChannelCode}
      impressionData={(deviceData?.devices || []).map(item => ({ ...item, name: toTitleCase(item?.name || '') }))}
      crossChannelData={channelDeviceData?.channelsDevice ?? []}
      handleTabChange={handleTabChange}
    />
  );
};

export default DeviceTabComponent;
