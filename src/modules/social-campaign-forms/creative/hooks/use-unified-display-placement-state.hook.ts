import { useMemo } from 'react';
import { AdSlotChannelData, Maybe, UnifiedAdItem } from 'types';
import { UnifiedCreativeFormInput } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  buildUnifiedCreativePlacementRowMap,
} from '../components/unified-creative-form/common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import { useUnifiedDisplayPlacements } from '../helpers/unified-display-ad.helper';

export type UnifiedDisplayMissingPlacementRow = {
  channelName?: string;
  logoUrl?: string;
  placements: string[];
};

export function useUnifiedDisplayPlacementState(options: {
  channels?: Maybe<Array<Maybe<AdSlotChannelData>>>;
  adItem?: UnifiedAdItem;
  isEditMode?: boolean;
  placementAssets: UnifiedCreativeFormInput['placementAssets'] | undefined;
}) {
  const { channels, adItem, isEditMode, placementAssets } = options;

  const { channelGroups } = useUnifiedDisplayPlacements({
    channels,
    adItem,
    isEditMode,
  });

  const missingPlacements = useMemo((): UnifiedDisplayMissingPlacementRow[] => {
    const rowMap = buildUnifiedCreativePlacementRowMap(Array.isArray(placementAssets) ? placementAssets : []);
    const rows: UnifiedDisplayMissingPlacementRow[] = [];
    for (const g of channelGroups) {
      const names = g.placements
        .filter(p => {
          const pid = String(p.placementId);
          const row = rowMap.get(pid);
          const url = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
          return !url;
        })
        .map(p => (p.placementName?.trim() ? p.placementName : String(p.placementId)));
      if (names.length === 0) continue;
      rows.push({
        channelName: g.channelName ?? undefined,
        logoUrl: g.channelLogo ?? undefined,
        placements: names,
      });
    }
    return rows;
  }, [channelGroups, placementAssets]);

  return { channelGroups, missingPlacements };
}
