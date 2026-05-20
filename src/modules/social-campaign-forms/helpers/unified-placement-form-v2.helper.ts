import {
  ChannelSelectionState,
  GenericPlacement,
  PlacementWithSearchFields,
  ChannelDataLike,
  PlacementAssetItem,
  PlacementWithAspectRatio,
  PlacementSelectionState,
  EditModeChannelToggleResult,
  EditModePlacementToggleResult,
} from './unified-placement-form-v2.types';

export const filterPlacementsByChannel = (
  allPlacements: GenericPlacement[],
  channelName: string | undefined,
): GenericPlacement[] => {
  if (!channelName) return [];
  return allPlacements.filter(p => p.channelName === channelName);
};

export const filterAllowedPlacements = (
  placements: GenericPlacement[],
  initialSelectedIds: Set<string | number>,
): GenericPlacement[] => {
  return placements.filter(p => p.placementId !== undefined && initialSelectedIds.has(p.placementId));
};

export const computeChannelSelectionState = (
  allPlacements: GenericPlacement[],
  channelName: string | undefined,
  selectedPlacements: { placementId: string | number }[],
  initialSelectedIds: Set<string | number>,
  _isEditMode: boolean = false,
): ChannelSelectionState => {
  const channelPlacements = filterPlacementsByChannel(allPlacements, channelName);
  // Use all channel placements in both edit and create mode
  const allowedPlacements = channelPlacements;
  const selectedIds = new Set(selectedPlacements.map(s => s.placementId));
  const selectedCount = allowedPlacements.filter(
    p => p.placementId !== undefined && selectedIds.has(p.placementId as string | number),
  ).length;
  const total = allowedPlacements.length;
  return {
    checked: selectedCount === total && total > 0,
    indeterminate: selectedCount > 0 && selectedCount < total,
    totalCount: total,
  };
};

export const computeChannelTogglePlacements = (
  allPlacements: GenericPlacement[],
  channelName: string | undefined,
  selectedPlacements: { placementId: string | number }[],
  initialSelectedIds: Set<string | number>,
  checked: boolean,
  _isEditMode: boolean = false,
): { placementId: string | number }[] => {
  const channelPlacements = filterPlacementsByChannel(allPlacements, channelName);
  // Use all channel placements in both edit and create mode
  const allowedPlacements = channelPlacements;
  const selectedIds = new Set(selectedPlacements.map(s => s.placementId));
  if (checked) {
    return allowedPlacements
      .filter(p => p.placementId !== undefined && !selectedIds.has(p.placementId as string | number))
      .map(p => ({ placementId: p.placementId as string | number }));
  }
  const allowedIds = new Set(allowedPlacements.map(p => p.placementId as string | number));
  return selectedPlacements.filter(s => allowedIds.has(s.placementId));
};

export const isPlacementDisabled = (
  initialSelectedIds: Set<string | number>,
  placementId: string | number,
): boolean => {
  return !initialSelectedIds.has(placementId);
};

export const filterChannelsBySearch = <T extends ChannelDataLike>(
  channels: T[],
  allPlacements: PlacementWithSearchFields[],
  searchQuery: string,
): T[] => {
  if (!searchQuery) return channels;
  const query = searchQuery.toLowerCase();
  const filteredPlacements = allPlacements.filter(p =>
    [p.placementName, p.channelName, p.adTypeName, p.platformName, p.placementGroupName].some(field =>
      field?.toLowerCase().includes(query),
    ),
  );
  const channelMap = new Map<string, T>();
  filteredPlacements.forEach(p => {
    const name = p.channelName || 'Unknown';
    if (name && !channelMap.has(name)) {
      const existingChannel = channels.find(c => c.channelName === name);
      if (existingChannel) {
        channelMap.set(name, existingChannel);
      }
    }
  });
  return Array.from(channelMap.values());
};

export const buildPlacementImagesMap = (placementAssets: PlacementAssetItem[] | undefined): Record<string, string> => {
  if (!Array.isArray(placementAssets)) return {};
  const newPlacementImages: Record<string, string> = {};
  placementAssets.forEach(asset => {
    if (asset?.placement_id && asset?.asset_url) {
      newPlacementImages[String(asset.placement_id)] = asset.asset_url;
    }
  });
  return newPlacementImages;
};

export const filterAvailableImagesByAspectRatio = (
  aspectRatioToUrls: Record<string, string[]> | undefined,
  editPlacement: { placementId: string | number } | null | undefined,
  availableImages: string[],
  allPlacements: PlacementWithAspectRatio[],
  imageDimensionsMap?: Record<string, { width: number; height: number }>,
): string[] => {
  if (!aspectRatioToUrls || !editPlacement) return availableImages;
  const placement = allPlacements.find(
    p => String(p.placementId ?? p.placement_id) === String(editPlacement.placementId),
  );
  const ar = placement?.metadata?.aspect_ratio ?? placement?.aspectRatio ?? placement?.aspect_ratio;

  // Match by any listed creative size (including multiple sizes per placement)
  if (placement?.dimensions) {
    const targetDimensions = parseDimensions(placement.dimensions);
    if (targetDimensions.length > 0) {
      if (imageDimensionsMap) {
        return availableImages.filter(url => {
          const imgDims = imageDimensionsMap[url];
          if (!imgDims) return false;
          return matchesDimensions(imgDims.width, imgDims.height, targetDimensions);
        });
      }
      return availableImages;
    }
  }

  if (!ar) return [];

  // Treat 16:9 as equivalent to 1.91:1 and vice versa
  const equivalentArs: string[] = [ar];
  if (ar === '16:9') {
    equivalentArs.push('1.91:1');
  } else if (ar === '1.91:1') {
    equivalentArs.push('16:9');
  }

  // Collect images from all equivalent aspect ratios
  const filteredImages: string[] = [];
  equivalentArs.forEach(equivalentAr => {
    if (aspectRatioToUrls[equivalentAr]) {
      filteredImages.push(...aspectRatioToUrls[equivalentAr]);
    }
  });

  // Remove duplicates
  return Array.from(new Set(filteredImages));
};

export const getPlacementSelectionState = (
  placement: GenericPlacement,
  isEditMode: boolean,
  generatePlacements: (string | number)[],
  selectedPlacements: { placementId: string | number }[],
  placementAssets: PlacementAssetItem[],
  placementImages: Record<string, string>,
): PlacementSelectionState => {
  const placementId = placement.placementId;
  if (placementId === undefined) {
    return {
      isSelected: false,
      imageUrl: undefined,
      assetItem: undefined,
    };
  }

  const isSelected = isEditMode
    ? generatePlacements.some((id: string | number) => String(id) === String(placementId))
    : selectedPlacements.some(s => s.placementId === placementId);

  const assetItem = placementAssets.find(a => String(a.placement_id) === String(placementId));
  const imageUrl = placementImages[String(placementId)] || assetItem?.asset_url;

  return {
    isSelected,
    imageUrl,
    assetItem,
  };
};

export const computeEditModeChannelToggle = (
  channelPlacements: GenericPlacement[],
  currentGeneratePlacements: (string | number)[],
  currentPlacementAssets: PlacementAssetItem[],
  placementImages: Record<string, string>,
  checked: boolean,
): EditModeChannelToggleResult => {
  const generatePlacements = [...currentGeneratePlacements];
  const placementAssets = [...currentPlacementAssets];

  if (checked) {
    // Add all channel placements to generatePlacements
    channelPlacements.forEach(placement => {
      const placementId = placement.placementId;
      if (placementId === undefined) return;

      const placementIdStr = String(placementId);
      if (!generatePlacements.some((id: string | number) => String(id) === placementIdStr)) {
        generatePlacements.push(placementId);
      }
      // Ensure placementAsset has this placement (with image if available)
      if (!placementAssets.some(a => String(a.placement_id) === placementIdStr)) {
        const existingImageUrl = placementImages[placementIdStr] || '';
        placementAssets.push({
          placement_id: placementId,
          asset_url: existingImageUrl,
        });
      }
    });
  } else {
    // Remove all channel placements from generatePlacements (but keep in placementAsset)
    const channelPlacementIds = new Set(
      channelPlacements
        .map(p => p.placementId)
        .filter((id): id is string | number => id !== undefined)
        .map(id => String(id)),
    );
    const newGeneratePlacements = generatePlacements.filter(
      (id: string | number) => !channelPlacementIds.has(String(id)),
    );
    return {
      newGeneratePlacements,
      newPlacementAssets: placementAssets,
    };
  }

  return {
    newGeneratePlacements: generatePlacements,
    newPlacementAssets: placementAssets,
  };
};

export const computeEditModePlacementToggle = (
  placement: GenericPlacement,
  currentGeneratePlacements: (string | number)[],
  currentPlacementAssets: PlacementAssetItem[],
  imageUrl: string | undefined,
  checked: boolean,
): EditModePlacementToggleResult => {
  const placementId = placement.placementId;
  if (placementId === undefined) {
    return {
      newGeneratePlacements: currentGeneratePlacements,
      newPlacementAssets: currentPlacementAssets,
    };
  }

  const generatePlacements = [...currentGeneratePlacements];
  const placementAssets = [...currentPlacementAssets];
  const placementIdStr = String(placementId);

  if (checked) {
    // Add to generatePlacements if not already present
    if (!generatePlacements.some((id: string | number) => String(id) === placementIdStr)) {
      generatePlacements.push(placementId);
    }
    // Ensure placementAsset has this placement (with image if available)
    if (!placementAssets.some(a => String(a.placement_id) === placementIdStr)) {
      placementAssets.push({
        placement_id: placementId,
        asset_url: imageUrl || '',
      });
    }
  } else {
    // Remove from generatePlacements (but keep in placementAsset so image stays)
    const newGeneratePlacements = generatePlacements.filter((id: string | number) => String(id) !== placementIdStr);
    return {
      newGeneratePlacements,
      newPlacementAssets: placementAssets,
    };
  }

  return {
    newGeneratePlacements: generatePlacements,
    newPlacementAssets: placementAssets,
  };
};

// Parse dimensions string (e.g., "1080x1920" or "1080x1920,1920x1080") into array of {width, height}
export const parseDimensions = (dimensions: string): Array<{ width: number; height: number }> => {
  if (!dimensions || typeof dimensions !== 'string') return [];

  const parts = dimensions.split(',').map(p => p.trim());
  const parsed: Array<{ width: number; height: number }> = [];

  for (const part of parts) {
    // Support multiple formats: "1080x1920", "1080:1920", "1080×1920" (Unicode × U+00D7)
    const separator = part.includes('x') || part.includes('X') ? /[xX]/ : part.includes('×') ? /×/ : /:/;
    const [widthStr, heightStr] = part.split(separator).map(s => s.trim());

    const width = parseInt(widthStr, 10);
    const height = parseInt(heightStr, 10);

    if (!isNaN(width) && !isNaN(height) && width > 0 && height > 0) {
      parsed.push({ width, height });
    }
  }

  return parsed;
};

// Check if image dimensions match any of the target dimensions
export const matchesDimensions = (
  imageWidth: number,
  imageHeight: number,
  targetDimensions: Array<{ width: number; height: number }>,
): boolean => {
  if (!targetDimensions || targetDimensions.length === 0) return false;

  return targetDimensions.some(target => imageWidth === target.width && imageHeight === target.height);
};

// Format placement name to show multiple dimensions in a single bracket with comma separation
// Example: "Yahoo O&O (300x250) (728x90) (300x600)" => "Yahoo O&O (300x250, 728x90, 300x600)"
export const formatPlacementName = (placementName: string): string => {
  if (!placementName) return '';

  // Match all dimension patterns like (300x250) or (1080×1920)
  const dimensionPattern = /\((\d+[x×]\d+)\)/g;
  const matches = placementName.match(dimensionPattern);

  if (!matches || matches.length <= 1) {
    // If no dimensions or only one dimension, return as-is
    return placementName;
  }

  // Extract the base name (before the first dimension)
  const firstDimensionIndex = placementName.indexOf(matches[0]);
  const baseName = placementName.substring(0, firstDimensionIndex).trim();

  // Extract all dimensions and join with commas
  const dimensions = matches.map(match => match.slice(1, -1)).join(', '); // Remove brackets and join

  // Return formatted name
  return `${baseName} (${dimensions})`;
};
