import type { UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import {
  resolvePlacementAdSizes,
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
} from './unified-display-ad.helper';

export type PlacementCheckFn = (placement: UnifiedDisplayPlacementEntry, checked?: boolean) => void;
export type ChannelToggleFn = (channelCode: string, checked?: boolean) => void;

/** Collects all unique WxH sizes from every placement across all channel groups. */
export function computePlacementSizes(channelGroups: UnifiedDisplayChannelGroup[]): string[] {
  const seen = new Set<string>();
  channelGroups.forEach(group =>
    group.placements.forEach(placement =>
      resolvePlacementAdSizes(placement).forEach(s => seen.add(s)),
    ),
  );
  return Array.from(seen);
}

/** Merges detected sizes to the front, deduplicating against existing. */
export function mergeDetectedSizes(detected: string[], existing: string[]): string[] {
  return detected.concat(existing.filter(s => !detected.includes(s)));
}

/**
 * Returns the next `extraSizes` array after adding newly-detected sizes that
 * are not already in `placementSizes` or `prevExtra`.
 */
export function applyExtraSizes(detected: string[], placementSizes: string[], prevExtra: string[]): string[] {
  const newExtra = detected.filter(s => !placementSizes.includes(s));
  if (newExtra.length === 0) return prevExtra;
  const prevSet = new Set(prevExtra);
  const toAdd = newExtra.filter(s => !prevSet.has(s));
  return toAdd.length > 0 ? [...prevExtra, ...toAdd] : prevExtra;
}

/** Validates a freeform size entry. Returns the normalised `WxH` string or null. */
export function parseSingleCustomSize(input: string): string | null {
  const typed = input.trim().toLowerCase().replace(/\s/g, '');
  return /^\d+x\d+$/i.test(typed) ? typed : null;
}

export type OrphanedSizeRemoval = {
  newSizes: string[];
  newExtraSizes: string[];
};

/**
 * Computes which ad sizes become orphaned when `deselectedIds` are unchecked,
 * then returns the filtered `size` and `extraSizes` arrays.
 * Returns null when nothing needs to be removed.
 */
export function computeOrphanedSizeRemoval(
  deselectedIds: string[],
  assets: UnifiedPlacementAssetFormRow[],
  currentSizes: string[],
  extraSizes: string[],
): OrphanedSizeRemoval | null {
  const deselectedSet = new Set(deselectedIds);

  const orphanCandidates = new Set<string>();
  assets.forEach(row => {
    if (deselectedSet.has(String(row.placementId)) && row.creativeSize) {
      orphanCandidates.add(row.creativeSize);
    }
  });
  if (orphanCandidates.size === 0) return null;

  const stillUsed = new Set<string>();
  assets.forEach(row => {
    if (
      !deselectedSet.has(String(row.placementId)) &&
      row.isPlacementChecked !== false &&
      row.assetUrl?.trim() &&
      row.creativeSize
    ) {
      stillUsed.add(row.creativeSize);
    }
  });

  const toRemove = new Set(Array.from(orphanCandidates).filter(s => !stillUsed.has(s)));
  if (toRemove.size === 0) return null;

  return {
    newSizes: currentSizes.filter(s => !toRemove.has(s)),
    newExtraSizes: extraSizes.filter(s => !toRemove.has(s)),
  };
}

/**
 * Returns updated placement assets with `isPlacementChecked: false` for placements
 * whose sizes are no longer covered by `remainingSizes`.
 * Returns null when nothing needs to change.
 */
export function computeOrphanedPlacementRemoval(
  remainingSizes: string[],
  channelGroups: UnifiedDisplayChannelGroup[],
  currentAssets: UnifiedPlacementAssetFormRow[],
): UnifiedPlacementAssetFormRow[] | null {
  if (!currentAssets.length) return null;

  const remainingSet = new Set(remainingSizes);
  const placementSizeMap = new Map<string, string[]>();
  channelGroups.forEach(group =>
    group.placements.forEach(p => placementSizeMap.set(String(p.placementId), resolvePlacementAdSizes(p))),
  );

  let changed = false;
  const next = currentAssets.map(asset => {
    if (!asset.isPlacementChecked) return asset;
    const sizes = placementSizeMap.get(String(asset.placementId)) ?? [];
    if (sizes.length > 0 && !sizes.some(s => remainingSet.has(s))) {
      changed = true;
      return { ...asset, isPlacementChecked: false };
    }
    return asset;
  });

  return changed ? next : null;
}

export type PlacementSizeAdditions = {
  extraToAdd: string[];
  toSelect: string[];
};

/**
 * Returns which sizes from a placement should be added to extraSizes and which
 * should be added to the selected sizes list.
 */
export function computePlacementSizeAdditions(
  placement: UnifiedDisplayPlacementEntry,
  placementSizes: string[],
  currentSelected: string[],
): PlacementSizeAdditions {
  const sizes = resolvePlacementAdSizes(placement);
  return {
    extraToAdd: sizes.filter(s => !placementSizes.includes(s)),
    toSelect: sizes.filter(s => !currentSelected.includes(s)),
  };
}
