import useSWR from 'swr';
import { useMemo } from 'react';
import { GetUnifiedAdSlotsAdvancedQueryVariables } from 'types';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import { ChannelData } from '@/modules/social-campaign-forms/ad-item/helper/placement.types';
// eslint-disable-next-line max-len
import { getChannelPlacements } from '@/modules/social-campaign-forms/ad-item/components/unified-ad-item-form/forms/unified-ad-item-placement-inventory-form/unified-ad-item-placement-form/unified-placement-form/available-placements/available-placements.component';

type AdSlotFilter = GetUnifiedAdSlotsAdvancedQueryVariables['filter'];
interface ReconciliationFormValues {
  adAccounts?: Array<{ dspCode?: string | null }> | null;
  adTypes?: Array<string | null> | null;
  devices?: string | Array<string | null> | null;
  dealType?: string | null;
  inventory?: { placements?: any[] | null } | null;
}

export const usePlacementChannelReconciliation = <T extends ReconciliationFormValues>(
  values: T,
  setValues: (fn: (prev: T) => T) => void,
  campaign?: { objective?: string | null },
) => {
  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const campaignObjective = campaign?.objective;

  const channels = useMemo(
    () =>
      (values?.adAccounts ?? []).map(adAccount => adAccount.dspCode).filter((code): code is string => Boolean(code)),
    [values?.adAccounts],
  );
  const adTypes = useMemo(
    () => (values?.adTypes ?? []).filter((adType): adType is string => Boolean(adType)),
    [values?.adTypes],
  );

  useSWR(
    channels.length > 0 && adTypes.length > 0
      ? { key: 'unified-ad-slots', channels, adTypes, devices: values?.devices, campaignObjective }
      : null,
    params =>
      adItemService.getUnifiedAdSlotsAdvanced(
        {
          filter: {
            channels: params.channels,
            adTypes: params.adTypes,
            deviceTypes: Array.isArray(params.devices) ? params.devices : params.devices ? [params.devices] : [],
            dealType: values?.dealType,
            ...(params.campaignObjective ? { campaignObjectives: [params.campaignObjective] } : {}),
          } as AdSlotFilter,
        },
        { silent: true },
      ),
    {
      onSuccess: socialPlacements => {
        if (!socialPlacements?.channels?.length) return;

        const validPlacementIds = new Set(
          socialPlacements.channels.flatMap(channel =>
            getChannelPlacements(channel as ChannelData).map(placement => placement.placementId),
          ),
        );

        setValues(prev => {
          const currentPlacements = prev.inventory?.placements ?? [];
          const filteredPlacements = currentPlacements.filter(
            placement => !!placement.placementId && validPlacementIds.has(placement.placementId),
          );

          if (filteredPlacements.length === currentPlacements.length) {
            return prev;
          }

          return {
            ...prev,
            inventory: {
              ...prev.inventory,
              placements: filteredPlacements,
            },
          };
        });
      },
    },
  );
};
