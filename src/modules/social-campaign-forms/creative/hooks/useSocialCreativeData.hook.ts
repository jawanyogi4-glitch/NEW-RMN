import { useMemo } from 'react';
import useSWR from 'swr';
import { ChannelCode, AdItemType } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { getUnifiedFieldsAndValues } from '@/modules/social-campaign-forms/ad-item/helper/social-ad-item-form.helper';

interface UseSocialCreativeDataProps {
  adItem: any;
  adType?: string | null;
}

export const useSocialCreativeData = ({ adItem, adType }: UseSocialCreativeDataProps) => {
  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);

  // Fetch campaign data
  const { data: campaignData } = useSWR(adItem?.campaignId ? ['campaign', adItem.campaignId] : null, ([, campaignId]) =>
    campaignService.getUnifiedCampaignById(campaignId, { silent: true }),
  );

  // Fetch unified creative sizes
  const { data: unifiedCreativeSizesData } = useSWR(
    adType && adType !== AdItemType.Display && adItem?.adAccounts && adItem.adAccounts.length > 0
      ? ['unified-creative-sizes-raw', adType, adItem.adAccounts]
      : null,
    () => {
      const filters = {
        adTypes: adType ? [adType] : [],
        dspCodes: adItem?.adAccounts
          ?.map((el: any) => el?.dspCode)
          .filter((code: any): code is ChannelCode => Object.values(ChannelCode).includes(code as ChannelCode)),
      };
      return creativeService.getUnifiedCreativeSizes(
        {
          filters,
          page: 1,
          pageSize: 100,
        },
        { silent: true },
      );
    },
  );

  // Fetch campaign config
  const { data: campaignConfig, isLoading: isCampaignConfigLoading } = useSWR(
    adItem?.id ? ['config-details', adItem.id] : null,
    () =>
      campaignService.findOffsiteCampaignConfig(
        {
          channels: adItem?.adAccounts?.map((adAccount: any) => adAccount?.dspCode) || Object.values(ChannelCode),
          requestedFields: ['ad_type', 'devices'],
          sort: '+rank',
        },
        { silent: true },
      ),
  );

  // Fetch social placements
  const { data: socialPlacements } = useSWR(
    campaignConfig &&
      adItem?.adAccounts &&
      adItem?.adAccounts?.length > 0 &&
      adType &&
      campaignData?.data?.getUnifiedCampaign
      ? [
          'creative-social-placements',
          adItem.adAccounts.map((adAccount: any) => adAccount?.dspCode),
          adType,
          getUnifiedFieldsAndValues(campaignConfig, 'devices').map((platform: any) => platform.value),
          campaignData.data.getUnifiedCampaign.objective,
        ]
      : null,
    ([, channels, adTypeParam, devices, campaignObjective]) => {
      const validPlacementIds =
        adItem?.inventory?.placements
          ?.map((placement: any) => String(placement.placementId ?? placement.groupId ?? ''))
          ?.filter(Boolean) || [];

      return adItemService.getUnifiedAdSlotsAdvanced(
        {
          filter: {
            channels,
            adTypes: [adTypeParam],
            deviceTypes: devices ? [...devices] : [],
            ...(validPlacementIds.length > 0 ? { placementIds: validPlacementIds } : {}),
            dealType: adItem?.dealType,
            ...(campaignObjective ? { campaignObjectives: [campaignObjective] } : {}),
          },
        },
        { silent: true },
      );
    },
  );

  // Filter placements based on ad item's inventory.placements
  const filteredSocialPlacements = useMemo(() => {
    if (!socialPlacements?.channels || !adItem?.inventory?.placements || adItem.inventory.placements.length === 0) {
      return socialPlacements;
    }

    // Create a Set of placement names/IDs from the ad item's inventory for fast lookup
    const allowedPlacementNames = new Set(
      adItem.inventory.placements.map((p: any) => p.name || p.placementName).filter(Boolean),
    );
    const allowedPlacementGroupNames = new Set(
      adItem.inventory.placements.map((p: any) => p.groupName || p.placementGroupName).filter(Boolean),
    );

    // Filter channels and their nested data to only include matching placements
    const filterChannelData = (data: any[]): any[] => {
      return data
        .map(item => {
          // If this is a placement (ad slot) level
          if (item.placementName) {
            // Check if this placement is in the allowed list
            const isAllowed =
              allowedPlacementNames.has(item.placementName) ||
              (item.placementGroupName && allowedPlacementGroupNames.has(item.placementGroupName));
            return isAllowed ? item : null;
          }

          // If this item has nested data, recursively filter it
          if (item.data && Array.isArray(item.data)) {
            const filteredData = filterChannelData(item.data);
            // Only include this level if it has matching placements in its subtree
            return filteredData.length > 0 ? { ...item, data: filteredData } : null;
          }

          return item;
        })
        .filter(Boolean);
    };

    const filteredChannels = socialPlacements.channels
      .map((channel: any) => {
        if (!channel.data) return channel;
        const filteredData = filterChannelData(channel.data);
        return filteredData.length > 0 ? { ...channel, data: filteredData } : null;
      })
      .filter(Boolean);

    return {
      ...socialPlacements,
      channels: filteredChannels,
    };
  }, [socialPlacements, adItem?.inventory?.placements]);

  // Check if has Carter DSP
  const hasCarterDsp = useMemo(() => {
    const hasCarterInAdAccounts = adItem?.adAccounts?.some((acc: any) => acc?.dspCode === ChannelCode.CarterDsp);
    const hasCarterInPlacements = filteredSocialPlacements?.channels?.some(
      (channel: any) => channel?.channelCode === ChannelCode.CarterDsp || channel?.dspCode === ChannelCode.CarterDsp,
    );
    return hasCarterInAdAccounts || hasCarterInPlacements;
  }, [adItem?.adAccounts, filteredSocialPlacements?.channels]);

  return {
    campaignData,
    unifiedCreativeSizesData,
    campaignConfig,
    isCampaignConfigLoading,
    socialPlacements: filteredSocialPlacements,
    hasCarterDsp,
  };
};
