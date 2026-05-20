import type { UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import type {
  UnifiedDisplayChannelGroup,
  UnifiedDisplayPlacementEntry,
} from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';

function clonePlacementAssets(
  placementAssets: UnifiedPlacementAssetFormRow[] | undefined,
): UnifiedPlacementAssetFormRow[] {
  return Array.isArray(placementAssets) ? [...placementAssets] : [];
}

function setPlacementCheckedWithOptionalAudio(
  current: UnifiedPlacementAssetFormRow[],
  placement: UnifiedDisplayPlacementEntry,
  checked: boolean,
  mainAudio: string,
): void {
  const id = String(placement.placementId);
  const idx = current.findIndex(a => String(a.placementId) === id);
  if (!checked) {
    if (idx >= 0) {
      current[idx] = { ...current[idx], placementId: id, isPlacementChecked: false };
    }
    return;
  }

  const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
  const patch: UnifiedPlacementAssetFormRow = {
    placementId: id,
    isPlacementChecked: true,
    ...(mainAudio ? { assetUrl: mainAudio } : {}),
    ...(aspectRatio ? { aspectRatio } : {}),
  };

  if (idx >= 0) {
    current[idx] = { ...current[idx], ...patch };
  } else {
    current.push(patch);
  }
}

export function applyAudioChannelPlacementToggle(
  channelGroups: UnifiedDisplayChannelGroup[],
  channelCode: string,
  checked: boolean | undefined,
  placementAssets: UnifiedPlacementAssetFormRow[] | undefined,
  mainAudio: string,
): UnifiedPlacementAssetFormRow[] {
  const group = channelGroups.find(g => g.channelCode === channelCode);
  if (!group) return clonePlacementAssets(placementAssets);

  const current = clonePlacementAssets(placementAssets);
  for (const placement of group.placements) {
    setPlacementCheckedWithOptionalAudio(current, placement, Boolean(checked), mainAudio);
  }
  return current;
}

export function applyAudioSinglePlacementToggle(
  placement: UnifiedDisplayPlacementEntry,
  checked: boolean | undefined,
  placementAssets: UnifiedPlacementAssetFormRow[] | undefined,
  mainAudio: string,
): UnifiedPlacementAssetFormRow[] {
  const current = clonePlacementAssets(placementAssets);
  setPlacementCheckedWithOptionalAudio(current, placement, Boolean(checked), mainAudio);
  return current;
}
