import { UnifiedCreativeSize } from 'types';
import { getUniqueAspectRatios } from './aspect-ratio-utils';

export interface PlacementObject {
  placement_id: string;
  aspect_ratio: string[];
  resolution?: string;
  label?: string;
}

const DEFAULT_ASPECT_RATIOS: string[] = [];

export const getAvailableAspectRatios = (
  unifiedCreativeSizes: UnifiedCreativeSize[],
  selectedCreativeSizes: string[],
  adType: string | undefined,
  selectedPlacements: PlacementObject[],
): string[] => {
  if (unifiedCreativeSizes.length > 0 && selectedCreativeSizes.length > 0 && adType) {
    const filteredSizes = unifiedCreativeSizes.filter(
      size =>
        size.aspectRatio && size.adType && selectedCreativeSizes.includes(size.aspectRatio) && size.adType === adType,
    );
    const ratios = filteredSizes.map(size => size.aspectRatio).filter(Boolean) as string[];
    if (ratios.length > 0) {
      return getUniqueAspectRatios(ratios);
    }
  }

  if (unifiedCreativeSizes.length > 0 && adType) {
    const filteredSizes = unifiedCreativeSizes.filter(size => size.aspectRatio && size.adType === adType);
    const ratios = filteredSizes.map(size => size.aspectRatio).filter(Boolean) as string[];
    if (ratios.length > 0) {
      return getUniqueAspectRatios(ratios);
    }
  }

  if (unifiedCreativeSizes.length > 0 && selectedCreativeSizes.length > 0) {
    const filteredSizes = unifiedCreativeSizes.filter(
      size => size.aspectRatio && selectedCreativeSizes.includes(size.aspectRatio),
    );
    const ratios = filteredSizes.map(size => size.aspectRatio).filter(Boolean) as string[];
    if (ratios.length > 0) {
      return getUniqueAspectRatios(ratios);
    }
  }

  if (selectedPlacements.length > 0) {
    const ratios = selectedPlacements.flatMap(p => p.aspect_ratio);
    if (ratios.length > 0) {
      return getUniqueAspectRatios(ratios);
    }
  }

  if (selectedCreativeSizes.length > 0) {
    const ratios = selectedCreativeSizes.flatMap(p => p);
    if (ratios.length > 0) {
      return getUniqueAspectRatios(ratios);
    }
  }

  return DEFAULT_ASPECT_RATIOS;
};

export const getPlacementsForAspectRatio = (placements: PlacementObject[], aspectRatio: string): PlacementObject[] => {
  return placements.filter(p => p.aspect_ratio.includes(aspectRatio));
};

export const getCurrentResolution = (creativeSizes: UnifiedCreativeSize[], placements: PlacementObject[]): string => {
  if (creativeSizes.length > 0) {
    const size = creativeSizes[0];
    if (size.width && size.height) {
      return `${size.width}x${size.height}`;
    }
  }

  const placement = placements[0];
  return placement?.resolution || '1080x1080';
};
