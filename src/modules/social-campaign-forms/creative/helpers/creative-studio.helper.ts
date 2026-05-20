import MediaService from '@/services/media/media.service';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { PlacementAssetItem, FormValues } from '../types/creative-studio.d';
import { parseDimensions, matchesDimensions } from '../../helpers/unified-placement-form-v2.helper';

export interface PlacementWithMultipleIds extends PlacementWithSelected {
  placement_id?: string | number;
  placement_code?: string;
  code?: string;
  key?: string;
}

export const AR_REL_TOLERANCE = 0.1;

export const normalizeAspectRatio = (input: string | undefined | null): string => {
  if (!input) return '';
  const trimmed = String(input).trim();
  const sep = trimmed.includes(':') ? ':' : trimmed.includes('x') || trimmed.includes('X') ? 'x' : ':';
  const parts = trimmed.split(sep).map(p => p.trim());
  if (parts.length !== 2) return '';
  const w = parseFloat(parts[0]);
  const h = parseFloat(parts[1]);
  if (!isFinite(w) || !isFinite(h) || w <= 0 || h <= 0) return '';
  return `${parts[0]}:${parts[1]}`;
};

export const aspectRatioToNumber = (ar: string): number | null => {
  if (!ar) return null;
  const sep = ar.includes(':') ? ':' : ar.includes('x') || ar.includes('X') ? 'x' : ':';
  const [wStr, hStr] = ar.split(sep).map(s => s.trim());
  const w = parseFloat(wStr);
  const h = parseFloat(hStr);
  if (!isFinite(w) || !isFinite(h) || h === 0) return null;
  return w / h;
};

export const areAspectRatiosWithinTolerance = (
  ratioA: number | null,
  ratioB: number | null,
  relTol = AR_REL_TOLERANCE,
): boolean => {
  if (ratioA === null || ratioB === null) return false;
  const base = Math.max(ratioA, ratioB);
  if (base === 0) return false;
  return Math.abs(ratioA - ratioB) / base <= relTol;
};

export const computeImageAspectRatio = async (url: string): Promise<number | null> => {
  try {
    const mediaService = new MediaService();
    const dimensions = await mediaService.getImageDimensionFromURL(url);
    if (dimensions && dimensions.width > 0 && dimensions.height > 0) {
      return dimensions.width / dimensions.height;
    }
  } catch (error) {
    console.error('Error computing image aspect ratio:', error);
  }
  return null;
};

/** Returns dimensions and aspect ratio from URL in one call (for batch assignment). */
export const getImageDimensionsAndAspectRatio = async (
  url: string,
  precomputedFromFile?: { width: number; height: number } | null,
): Promise<{ width: number; height: number; aspectRatioNum: number } | null> => {
  if (precomputedFromFile && precomputedFromFile.width > 0 && precomputedFromFile.height > 0) {
    return {
      width: precomputedFromFile.width,
      height: precomputedFromFile.height,
      aspectRatioNum: precomputedFromFile.width / precomputedFromFile.height,
    };
  }
  try {
    const mediaService = new MediaService();
    const dimensions = await mediaService.getImageDimensionFromURL(url);
    if (dimensions && dimensions.width > 0 && dimensions.height > 0) {
      return {
        width: dimensions.width,
        height: dimensions.height,
        aspectRatioNum: dimensions.width / dimensions.height,
      };
    }
  } catch (error) {
    console.error('Error getting image dimensions:', error);
  }
  return null;
};

/**
 * Finds all placements that match the exact dimensions of the uploaded image.
 * Checks both the dimensions string field (e.g., "1080×1920") and metadata.width/height.
 */
export const findPlacementsByDimensions = async (
  imageUrl: string,
  allPlacements: PlacementWithSelected[],
): Promise<PlacementWithSelected[]> => {
  try {
    const mediaService = new MediaService();
    const imageDimensions = await mediaService.getImageDimensionFromURL(imageUrl);

    if (!imageDimensions || !imageDimensions.width || !imageDimensions.height) {
      return [];
    }

    const { width: imageWidth, height: imageHeight } = imageDimensions;
    const matchingPlacements: PlacementWithSelected[] = [];

    for (const placement of allPlacements) {
      let matched = false;

      // Method 1: Check dimensions field (string like "1080×1920" or "1080×1920,1920×1080")
      if (placement.dimensions) {
        const targetDimensions = parseDimensions(placement.dimensions);
        if (matchesDimensions(imageWidth, imageHeight, targetDimensions)) {
          matched = true;
        }
      }

      // Method 2: Check metadata.width and metadata.height (numeric values)
      if (!matched && placement.metadata) {
        const metaWidth = placement.metadata.width || (placement as { width?: number }).width;
        const metaHeight = placement.metadata.height || (placement as { height?: number }).height;

        if (metaWidth && metaHeight && imageWidth === metaWidth && imageHeight === metaHeight) {
          matched = true;
        }
      }

      if (matched) {
        matchingPlacements.push(placement);
      }
    }

    return matchingPlacements;
  } catch (error) {
    console.error('Error finding placements by dimensions:', error);
    return [];
  }
};

/**
 * Finds all placements that match the aspect ratio of the uploaded image (within tolerance).
 * Uses the same aspect ratio matching logic as image assignment.
 */
export const findPlacementsByAspectRatio = async (
  imageUrl: string,
  allPlacements: PlacementWithSelected[],
  precomputedDimensions?: { width: number; height: number } | null,
): Promise<PlacementWithSelected[]> => {
  try {
    let imageWidth: number;
    let imageHeight: number;

    if (precomputedDimensions && precomputedDimensions.width > 0 && precomputedDimensions.height > 0) {
      imageWidth = precomputedDimensions.width;
      imageHeight = precomputedDimensions.height;
    } else {
      const mediaService = new MediaService();
      const imageDimensions = await mediaService.getImageDimensionFromURL(imageUrl);

      if (!imageDimensions || !imageDimensions.width || !imageDimensions.height) {
        return [];
      }

      imageWidth = imageDimensions.width;
      imageHeight = imageDimensions.height;
    }

    const imageAspectRatio = imageWidth / imageHeight;
    const matchingPlacements: PlacementWithSelected[] = [];

    for (const placement of allPlacements) {
      let matched = false;

      const ar = placement.aspectRatio || placement.metadata?.aspect_ratio;
      const dimTargets = placement.dimensions ? parseDimensions(placement.dimensions) : [];
      const hasParsedDimensions = dimTargets.length > 0;

      // Any declared size list (including multiple sizes per placement): match by exact pixels first
      if (hasParsedDimensions && matchesDimensions(imageWidth, imageHeight, dimTargets)) {
        matched = true;
      } else if (hasParsedDimensions && ar === 'Multiple') {
        // Strict: "Multiple" placements only match listed sizes, not loose AR tolerance
        matched = false;
      } else if (!hasParsedDimensions || ar !== 'Multiple') {
        // Standard aspect ratio matching with tolerance (when no size list, or list did not match a non-Multiple placement)
        let placementArNum: number | null = null;

        if (ar) {
          placementArNum = aspectRatioToNumber(normalizeAspectRatio(String(ar)));
        }

        if (!placementArNum && placement.metadata) {
          const derivedAr = deriveAspectRatioFromMeta(placement.metadata);
          if (derivedAr) {
            placementArNum = aspectRatioToNumber(derivedAr);
          }
        }

        if (placementArNum !== null && areAspectRatiosWithinTolerance(imageAspectRatio, placementArNum)) {
          matched = true;
        }
      }

      if (matched) {
        matchingPlacements.push(placement);
      }
    }

    return matchingPlacements;
  } catch (error) {
    console.error('Error finding placements by aspect ratio:', error);
    return [];
  }
};

export const bucketAspectRatioLabel = (ratio: number | null): string => {
  if (ratio === null || !isFinite(ratio) || ratio <= 0) return 'N/A';
  const candidates: Array<{ label: string; value: number }> = [
    { label: '1:1', value: 1 },
    { label: '4:5', value: 4 / 5 },
    { label: '5:4', value: 5 / 4 },
    { label: '9:16', value: 9 / 16 },
    { label: '16:9', value: 16 / 9 },
    { label: '1.91:1', value: 1.91 },
  ];
  let best = { label: '', diff: Number.POSITIVE_INFINITY } as { label: string; diff: number };
  for (const c of candidates) {
    const diff = Math.abs(c.value - ratio);
    if (diff < best.diff) best = { label: c.label, diff };
  }
  if (best.diff / Math.max(ratio, 1) <= AR_REL_TOLERANCE) return best.label;
  return `${ratio.toFixed(3)}:1`;
};

export const ensureGalleryAspectRatio = async (url: string, cache: Map<string, number | null>): Promise<void> => {
  if (!cache.has(url) || cache.get(url) == null) {
    cache.set(url, await computeImageAspectRatio(url));
  }
};

export const chooseReplacementForAspectRatio = (
  targetAr: number | null,
  gallery: string[],
  urlToArNum: Map<string, number | null>,
  eps: number = 0.005,
): string | undefined => {
  if (targetAr === null) return undefined;
  for (const url of gallery) {
    const imgAr = urlToArNum.get(url) ?? null;
    if (imgAr !== null && Math.abs(imgAr - targetAr) <= eps) return url;
  }
  let bestUrl: string | undefined;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (const url of gallery) {
    const imgAr = urlToArNum.get(url) ?? null;
    if (imgAr !== null) {
      const within = areAspectRatiosWithinTolerance(imgAr, targetAr);
      const diff = Math.abs(imgAr - targetAr);
      if (within && diff < bestDiff) {
        bestDiff = diff;
        bestUrl = url;
      }
    }
  }
  return bestUrl;
};

/**
 * Derive aspect ratio string from metadata (width and height)
 */
export const deriveAspectRatioFromMeta = (
  meta?: { width?: number; height?: number } | Record<string, unknown>,
): string => {
  const w = Number(meta?.width);
  const h = Number(meta?.height);
  if (isFinite(w) && isFinite(h) && w > 0 && h > 0) {
    return `${w}:${h}`;
  }
  return '';
};

export const getPlacementMeta = (
  placementId: number | string,
  allPlacements: PlacementWithMultipleIds[],
): { aspectRatio?: string; width?: number; height?: number; placement?: PlacementWithMultipleIds } => {
  const asString = String(placementId);
  const asNum = Number(placementId);
  const isNumValid = isFinite(asNum);
  const candidates = allPlacements || [];

  let placement = candidates.find(ap => {
    const pidNum = Number(ap?.placementId ?? ap?.placement_id);
    const pidStr = String(ap?.placementId ?? ap?.placement_id ?? ap?.placement_code ?? ap?.code ?? ap?.key ?? '');
    return (isNumValid && isFinite(pidNum) && pidNum === asNum) || pidStr === asString;
  });

  if (!placement) {
    placement = candidates.find(ap => String(ap?.placement_code ?? ap?.code ?? ap?.key ?? '') === asString);
  }

  const aspectRatio = placement?.aspectRatio;
  const width = placement
    ? placement.metadata?.width || (placement as { width?: number }).width || (placement.metadata as { w?: number })?.w
    : undefined;
  const height = placement
    ? placement.metadata?.height ||
      (placement as { height?: number }).height ||
      (placement.metadata as { h?: number })?.h
    : undefined;

  return { aspectRatio, width, height, placement };
};

export const computePlacementAspectRatioById = (
  selectedPlacementsDetailed: PlacementWithSelected[],
  allPlacements: PlacementWithMultipleIds[],
): Map<string, number | null> => {
  const map = new Map<string, number | null>();

  try {
    for (const placement of selectedPlacementsDetailed || []) {
      const pid = String(placement.placementId ?? (placement as { placement_id?: string | number }).placement_id);
      const meta = getPlacementMeta(pid, allPlacements);
      let ar = normalizeAspectRatio(String(meta?.aspectRatio));
      let arNum = aspectRatioToNumber(ar);

      if (!arNum && meta) {
        const normalizedFallback = normalizeAspectRatio(deriveAspectRatioFromMeta(meta));
        ar = normalizedFallback || ar;
        arNum = aspectRatioToNumber(ar);
      }

      map.set(pid, arNum ?? null);
    }
  } catch (error) {
    console.error('Error computing placement aspect ratio:', error);
  }

  return map;
};

export const buildMissingPlacementGroups = (
  selectedPlacementsDetailed: PlacementWithSelected[],
  values: FormValues,
  allPlacements: PlacementWithMultipleIds[],
  remainingAspectRatios: string[] | undefined,
  channelLogoMap: Map<string, string | undefined> | undefined,
): Array<{ channelName: string; logoUrl?: string; placements: Array<{ id: number; name: string }> }> => {
  if (!selectedPlacementsDetailed || selectedPlacementsDetailed.length === 0) return [];

  const assetUrl = values?.assetUrl;
  const hasUploadedImages =
    assetUrl &&
    ((Array.isArray(assetUrl) && assetUrl.length > 0) || (!Array.isArray(assetUrl) && assetUrl.trim().length > 0));

  if (!hasUploadedImages) return [];

  const selectedIds = new Set(
    selectedPlacementsDetailed.map(sp =>
      String(sp.placementId ?? (sp as { placement_id?: string | number }).placement_id),
    ),
  );

  const placementsWithImages = new Set<string>();
  if (Array.isArray(values?.placementAsset)) {
    values.placementAsset.forEach((asset: PlacementAssetItem) => {
      if (asset.placement_id && asset.asset_url) {
        placementsWithImages.add(String(asset.placement_id));
      }
    });
  }

  const candidates = (allPlacements || []).filter(p => {
    const pidKey = String(p?.placement_id ?? p.placementId ?? p?.placement_code ?? p?.code);
    const ar = p?.metadata?.aspect_ratio || p?.aspectRatio;
    const isMissingAR = !ar || String(ar).trim().length === 0;
    const isRemainingAR = remainingAspectRatios?.includes(String(ar));
    const hasNoImage = !placementsWithImages.has(pidKey);
    return (
      selectedIds.has(pidKey) &&
      hasNoImage &&
      (isMissingAR || isRemainingAR || (hasUploadedImages && !placementsWithImages.has(pidKey)))
    );
  });

  const logoMap = channelLogoMap || new Map<string, string | undefined>();
  const groups: Record<string, { logoUrl?: string; placements: Array<{ id: number; name: string }> }> = {};

  for (const p of candidates) {
    const channelName = p?.channelName || p?.platformName || (p as { channel?: string }).channel || 'Unknown';
    const pid = Number(p?.placement_id ?? p.placementId);
    const pname = p?.placementName || p?.placement_code || (p as { name?: string }).name || 'Placement';
    const placement = p as { logoUrl?: string; channelLogo?: string; platformLogo?: string };
    const logoUrl =
      placement.logoUrl ||
      placement.channelLogo ||
      placement.platformLogo ||
      (logoMap instanceof Map ? logoMap.get(String(channelName)) : undefined);

    if (!groups[channelName]) groups[channelName] = { logoUrl, placements: [] };
    if (!groups[channelName].logoUrl && logoUrl) groups[channelName].logoUrl = logoUrl;
    groups[channelName].placements.push({ id: pid, name: pname });
  }

  return Object.entries(groups).map(([channelName, data]) => ({
    channelName,
    logoUrl: data.logoUrl,
    placements: data.placements,
  }));
};

/**
 * Merges one image into the placement-asset map using the same matching logic as assignImageByAspectRatio.
 * Used for single-image assignment and for batched assignment without duplicating logic.
 */
export const mergeImageIntoPlacementMap = (
  byId: Map<string, PlacementAssetItem>,
  imageUrl: string,
  targetAspectRatioNum: number | null,
  imageDimensions: { width: number; height: number } | null,
  selectedPlacementsDetailed: PlacementWithSelected[],
  placementAspectRatioById: Map<string, number | null>,
  allPlacements: PlacementWithMultipleIds[] | undefined,
): boolean => {
  const imageArNum =
    targetAspectRatioNum ??
    (imageDimensions?.width && imageDimensions?.height ? imageDimensions.width / imageDimensions.height : null);
  if (imageArNum === null && !(imageDimensions && imageDimensions.width && imageDimensions.height)) {
    return false;
  }

  let matchedAny = false;

  for (const placement of selectedPlacementsDetailed || []) {
    const pid = String(placement.placementId ?? (placement as { placement_id?: string | number }).placement_id);

    // Skip if this placement already has an image assigned
    if (byId.has(pid)) {
      continue;
    }

    let ar: string | undefined;
    let dimensions: string | undefined;

    if (allPlacements && allPlacements.length > 0) {
      const fullPlacement = getPlacementMeta(pid, allPlacements);
      ar =
        fullPlacement?.aspectRatio ??
        fullPlacement?.placement?.aspectRatio ??
        fullPlacement?.placement?.metadata?.aspect_ratio ??
        placement.aspectRatio ??
        placement.metadata?.aspect_ratio;
      dimensions =
        (fullPlacement?.placement as { dimensions?: string } | undefined)?.dimensions ?? placement.dimensions;
    } else {
      ar = placement.aspectRatio ?? placement.metadata?.aspect_ratio;
      dimensions = placement.dimensions;
    }

    // Strategy 1: Try to extract dimensions from placement ID and match exactly
    if (imageDimensions) {
      const dimensionMatch = pid.match(/(\d{3,4})[×xX](\d{3,4})/);
      if (dimensionMatch) {
        const targetWidth = parseInt(dimensionMatch[1], 10);
        const targetHeight = parseInt(dimensionMatch[2], 10);
        if (imageDimensions.width === targetWidth && imageDimensions.height === targetHeight) {
          byId.set(pid, { placement_id: pid, asset_url: imageUrl });
          matchedAny = true;
          continue;
        }
      }
    }

    // Strategy 2: Match any listed creative size (supports multiple sizes per placement, not only aspectRatio "Multiple")
    if (dimensions && imageDimensions) {
      const targetDimensions = parseDimensions(dimensions);
      if (targetDimensions.length > 0) {
        if (matchesDimensions(imageDimensions.width, imageDimensions.height, targetDimensions)) {
          byId.set(pid, { placement_id: pid, asset_url: imageUrl });
          matchedAny = true;
          continue;
        }
        if (ar === 'Multiple') {
          continue;
        }
      }
    }

    // Strategy 3: Match by aspect ratio tolerance
    const arNumFromMap = placementAspectRatioById.get(pid) ?? null;
    const placementArNum = arNumFromMap ?? aspectRatioToNumber(normalizeAspectRatio(ar ?? ''));
    if (placementArNum !== null && areAspectRatiosWithinTolerance(placementArNum, imageArNum)) {
      byId.set(pid, { placement_id: pid, asset_url: imageUrl });
      matchedAny = true;
    }
  }

  return matchedAny;
};

export const PLACEMENT_IMAGE_NO_MATCH_MESSAGE =
  'This image does not match any of the selected placement aspect ratios or dimensions. Please select another image.';

/**
 * Batch-assigns multiple images to selected placements in one pass, merging into a single placement-asset map.
 * Avoids stale Formik state by not calling setFieldValue per image.
 */
export const batchAssignImagesToPlacements = (
  initialPlacementAsset: PlacementAssetItem[],
  images: Array<{
    imageUrl: string;
    targetAspectRatioNum: number | null;
    imageDimensions: { width: number; height: number } | null;
  }>,
  selectedPlacementsDetailed: PlacementWithSelected[],
  placementAspectRatioById: Map<string, number | null>,
  allPlacements: PlacementWithMultipleIds[] | undefined,
): { mergedPlacementAsset: PlacementAssetItem[]; imagesWithNoMatch: string[] } => {
  const byId = new Map<string, PlacementAssetItem>((initialPlacementAsset || []).map(a => [String(a.placement_id), a]));
  const imagesWithNoMatch: string[] = [];

  for (const { imageUrl, targetAspectRatioNum, imageDimensions } of images) {
    const matched = mergeImageIntoPlacementMap(
      byId,
      imageUrl,
      targetAspectRatioNum,
      imageDimensions,
      selectedPlacementsDetailed,
      placementAspectRatioById,
      allPlacements,
    );
    if (!matched && selectedPlacementsDetailed.length > 0) {
      imagesWithNoMatch.push(imageUrl);
    }
  }

  // Ensure all selected placements have entries with smart fallback matching
  if (images.length > 0) {
    for (const placement of selectedPlacementsDetailed) {
      const pid = String(placement.placementId ?? (placement as { placement_id?: string | number }).placement_id);

      // Skip if already mapped
      if (byId.has(pid)) {
        continue;
      }

      // Try to find the best matching image based on placement requirements
      let bestMatchUrl: string | null = null;
      const placementArNum = placementAspectRatioById.get(pid) ?? null;

      // Strategy 1: Extract dimensions from placement ID and find exact match
      const dimensionMatch = pid.match(/(\d{3,4})[×xX](\d{3,4})/);
      if (dimensionMatch) {
        const targetWidth = parseInt(dimensionMatch[1], 10);
        const targetHeight = parseInt(dimensionMatch[2], 10);

        for (const img of images) {
          if (img.imageDimensions?.width === targetWidth && img.imageDimensions?.height === targetHeight) {
            bestMatchUrl = img.imageUrl;
            break;
          }
        }
      }

      // Strategy 2: Match by aspect ratio closeness
      if (!bestMatchUrl && placementArNum !== null) {
        let bestMatch: { url: string; diff: number } | null = null;

        for (const img of images) {
          if (img.targetAspectRatioNum !== null) {
            const diff = Math.abs(img.targetAspectRatioNum - placementArNum);
            if (!bestMatch || diff < bestMatch.diff) {
              bestMatch = { url: img.imageUrl, diff };
            }
          }
        }

        if (bestMatch) {
          bestMatchUrl = bestMatch.url;
        }
      }

      // Strategy 3: Last resort - use first image
      if (!bestMatchUrl) {
        bestMatchUrl = images[0].imageUrl;
      }

      if (bestMatchUrl) {
        byId.set(pid, { placement_id: pid, asset_url: bestMatchUrl });
      }
    }
  }

  return {
    mergedPlacementAsset: Array.from(byId.values()),
    imagesWithNoMatch,
  };
};

export const assignImageByAspectRatio = async (
  imageUrl: string,
  targetAspectRatioNum: number | null,
  selectedPlacementsDetailed: PlacementWithSelected[],
  placementAspectRatioById: Map<string, number | null>,
  values: FormValues,
  setFieldValue: <T>(field: string, value: T) => void,
  onError?: (message: string) => void,
  allPlacements?: PlacementWithMultipleIds[],
): Promise<void> => {
  if (targetAspectRatioNum === null) {
    if (onError) {
      onError('Unable to determine image aspect ratio. Please try another image.');
    }
    return;
  }

  let imageDimensions: { width: number; height: number } | null = null;
  try {
    const mediaService = new MediaService();
    const dims = await mediaService.getImageDimensionFromURL(imageUrl);
    if (dims && dims.width && dims.height) {
      imageDimensions = { width: dims.width, height: dims.height };
    }
  } catch (error) {
    console.error('Failed to get image dimensions:', error);
  }

  const existing: PlacementAssetItem[] = Array.isArray(values?.placementAsset) ? [...values.placementAsset] : [];
  const byId = new Map<string, PlacementAssetItem>(existing.map(a => [String(a.placement_id), a]));

  const matchedAny = mergeImageIntoPlacementMap(
    byId,
    imageUrl,
    targetAspectRatioNum,
    imageDimensions,
    selectedPlacementsDetailed,
    placementAspectRatioById,
    allPlacements,
  );

  if (!matchedAny && selectedPlacementsDetailed.length > 0 && onError) {
    onError(PLACEMENT_IMAGE_NO_MATCH_MESSAGE);
    return;
  }

  setFieldValue<PlacementAssetItem[]>('placementAsset', Array.from(byId.values()));
};

export const normalizeAssetUrl = (assetUrl: string | string[] | undefined | null): string[] => {
  if (!assetUrl) return [];
  if (Array.isArray(assetUrl)) return assetUrl.filter(Boolean) as string[];
  if (typeof assetUrl === 'string' && assetUrl.trim().length > 0) return [assetUrl];
  return [];
};

/** True when two asset URLs refer to the same upload (trim; absolute URLs also match origin+pathname). */
export const sameAssetUrl = (a: string | undefined, b: string | undefined): boolean => {
  const x = (a ?? '').trim();
  const y = (b ?? '').trim();
  if (!x || !y) return false;
  if (x === y) return true;
  try {
    const ux = new URL(x);
    const uy = new URL(y);
    return ux.origin === uy.origin && ux.pathname === uy.pathname;
  } catch {
    return false;
  }
};

export const updatePlacementAssetsAfterRemoval = (
  removeUrl: string,
  newGallery: string[],
  placementAspectRatioById: Map<string, number | null>,
  urlToArNum: Map<string, number | null>,
  currentPlacementAssets: PlacementAssetItem[],
  originalPlacementAssets?: Array<{ placement_id: string | number; asset_url: string }>,
): PlacementAssetItem[] => {
  if (!Array.isArray(currentPlacementAssets) || currentPlacementAssets.length === 0) {
    return [];
  }

  const byId = new Map<string, PlacementAssetItem>(currentPlacementAssets.map(a => [String(a.placement_id), a]));

  // Create a map of original placement assets for quick lookup
  const originalAssetsMap = new Map<string, string>();
  if (originalPlacementAssets && Array.isArray(originalPlacementAssets)) {
    originalPlacementAssets.forEach(asset => {
      if (asset.placement_id && asset.asset_url) {
        originalAssetsMap.set(String(asset.placement_id), asset.asset_url);
      }
    });
  }

  const affected = currentPlacementAssets.filter(e => e?.asset_url && sameAssetUrl(e.asset_url, removeUrl));

  if (affected.length === 0) {
    return currentPlacementAssets;
  }

  for (const entry of affected) {
    const pid = String(entry.placement_id);
    const arNum = placementAspectRatioById.get(pid) ?? null;
    const bestUrl = chooseReplacementForAspectRatio(arNum, newGallery, urlToArNum);

    if (bestUrl) {
      byId.set(pid, { placement_id: pid, asset_url: bestUrl });
    } else if (originalAssetsMap.has(pid)) {
      const originalUrl = originalAssetsMap.get(pid)!;
      byId.set(pid, { placement_id: pid, asset_url: originalUrl });
    } else {
      byId.delete(pid);
    }
  }

  return Array.from(byId.values());
};

/**
 * Associates existing uploaded images with newly selected placements based on aspect ratio matching.
 * This function is called when placements are selected AFTER images have already been uploaded.
 */
export const associateExistingImagesWithPlacements = async (
  newlyAddedPlacements: PlacementWithSelected[],
  currentAssetUrls: string[],
  currentPlacementAssets: PlacementAssetItem[],
  allPlacements: PlacementWithMultipleIds[],
): Promise<PlacementAssetItem[]> => {
  // If no images uploaded yet, nothing to associate
  if (!currentAssetUrls || currentAssetUrls.length === 0) {
    return currentPlacementAssets;
  }

  // If no newly added placements, nothing to do
  if (!newlyAddedPlacements || newlyAddedPlacements.length === 0) {
    return currentPlacementAssets;
  }

  // Build a map of existing placement associations to avoid duplicates
  const byId = new Map<string, PlacementAssetItem>(currentPlacementAssets.map(a => [String(a.placement_id), a]));

  // Compute aspect ratios for all newly added placements
  const placementAspectRatioById = computePlacementAspectRatioById(newlyAddedPlacements, allPlacements);

  // Compute aspect ratio and dimensions for each uploaded image
  const mediaService = new MediaService();
  const imageDataMap = new Map<string, { arNum: number | null; width: number; height: number }>();

  await Promise.all(
    currentAssetUrls.map(async url => {
      try {
        const arNum = await computeImageAspectRatio(url);
        const dimensions = await mediaService.getImageDimensionFromURL(url);
        imageDataMap.set(url, {
          arNum: arNum ?? null,
          width: dimensions?.width ?? 0,
          height: dimensions?.height ?? 0,
        });
      } catch (error) {
        console.error(`Error computing data for image ${url}:`, error);
        imageDataMap.set(url, { arNum: null, width: 0, height: 0 });
      }
    }),
  );

  // For each newly added placement, find compatible images
  for (const placement of newlyAddedPlacements) {
    const pid = String(placement.placementId ?? (placement as { placement_id?: string | number }).placement_id);

    // Skip if this placement already has an image assigned
    if (byId.has(pid)) {
      continue;
    }

    // Get placement's aspect ratio and dimensions info
    const meta = getPlacementMeta(pid, allPlacements);
    const ar = meta?.aspectRatio ?? meta?.placement?.aspectRatio ?? meta?.placement?.metadata?.aspect_ratio;
    const dimensions = meta?.placement?.dimensions;
    const placementArNum = placementAspectRatioById.get(pid) ?? null;

    // Find the first compatible image
    let matchedImageUrl: string | null = null;

    // Strategy 1: Try to extract dimensions from placement ID (e.g., "facebook_1080×1920" → 1080x1920)
    const dimensionMatch = pid.match(/(\d{3,4})[×xX](\d{3,4})/);
    if (dimensionMatch && !matchedImageUrl) {
      const targetWidth = parseInt(dimensionMatch[1], 10);
      const targetHeight = parseInt(dimensionMatch[2], 10);

      for (const [imageUrl, imageData] of Array.from(imageDataMap.entries())) {
        if (imageData.width === targetWidth && imageData.height === targetHeight) {
          matchedImageUrl = imageUrl;
          break;
        }
      }
    }

    // Strategy 2: Match by any listed size (multiple sizes per placement)
    const listedSizes = dimensions ? parseDimensions(dimensions) : [];
    if (!matchedImageUrl && listedSizes.length > 0) {
      for (const [imageUrl, imageData] of Array.from(imageDataMap.entries())) {
        if (imageData.width > 0 && imageData.height > 0) {
          if (matchesDimensions(imageData.width, imageData.height, listedSizes)) {
            matchedImageUrl = imageUrl;
            break;
          }
        }
      }
    }

    const strictMultipleNoListedSizeMatch = !matchedImageUrl && ar === 'Multiple' && listedSizes.length > 0;

    // Strategy 3: Match by aspect ratio tolerance
    if (!strictMultipleNoListedSizeMatch && !matchedImageUrl && placementArNum !== null) {
      for (const [imageUrl, imageData] of Array.from(imageDataMap.entries())) {
        if (imageData.arNum !== null && areAspectRatiosWithinTolerance(imageData.arNum, placementArNum)) {
          matchedImageUrl = imageUrl;
          break;
        }
      }
    }

    // Strategy 4: Smart fallback - find best matching image by aspect ratio closeness
    if (
      !strictMultipleNoListedSizeMatch &&
      !matchedImageUrl &&
      placementArNum !== null &&
      currentAssetUrls.length > 0
    ) {
      let bestMatch: { url: string; diff: number } | null = null;

      for (const [imageUrl, imageData] of Array.from(imageDataMap.entries())) {
        if (imageData.arNum !== null) {
          const diff = Math.abs(imageData.arNum - placementArNum);
          if (!bestMatch || diff < bestMatch.diff) {
            bestMatch = { url: imageUrl, diff };
          }
        }
      }

      if (bestMatch) {
        matchedImageUrl = bestMatch.url;
      }
    }

    // Strategy 5: Last resort - use first available image only if absolutely no match found
    if (!strictMultipleNoListedSizeMatch && !matchedImageUrl && currentAssetUrls.length > 0) {
      matchedImageUrl = currentAssetUrls[0];
    }

    // Always create an association for every placement
    if (matchedImageUrl) {
      byId.set(pid, { placement_id: pid, asset_url: matchedImageUrl });
    }
  }

  return Array.from(byId.values());
};
