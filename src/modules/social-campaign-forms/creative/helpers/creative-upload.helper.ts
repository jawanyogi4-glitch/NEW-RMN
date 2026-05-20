import logger from '@/common/logger';
import { showAlert, showDialog } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import {
  getMediaFileValidations,
  validateImageFromPicker,
} from '../../helpers/placement-media-picker.helper';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { MissingPlacementGroup } from '../types/creative-studio.d';
import {
  computeImageAspectRatio,
  bucketAspectRatioLabel,
  ensureGalleryAspectRatio,
  chooseReplacementForAspectRatio,
  updatePlacementAssetsAfterRemoval,
  normalizeAssetUrl,
  sameAssetUrl,
} from './creative-studio.helper';

/**
 * Get video metadata (duration, width, height)
 */
const getVideoMetadata = (file: File): Promise<{ duration: number; width: number; height: number }> => {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    const objectUrl = URL.createObjectURL(file);

    video.onloadedmetadata = () => {
      URL.revokeObjectURL(objectUrl);
      resolve({
        duration: video.duration,
        width: video.videoWidth,
        height: video.videoHeight,
      });
    };

    video.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Failed to load video metadata'));
    };

    video.src = objectUrl;
  });
};

export interface UploadValidationOptions {
  maxFileSize?: number;
  acceptedExtensions?: string[];
  adSize?: string;
  maxDuration?: number;
  minDuration?: number;
  maxVideoDimensions?: { width: number; height: number };
  minVideoDimensions?: { width: number; height: number };
}

export interface UploadFileResult {
  url: string;
  success: boolean;
  error?: string;
}

/**
 * Common upload function with validations for images/videos
 * Used in both edit modal and studio upload panel
 */
export const uploadFileWithValidations = async (
  file: File,
  validations?: UploadValidationOptions,
  onValidationError?: (error: string) => void
): Promise<string> => {
  // Validate file size and extension
  if (validations?.maxFileSize || validations?.acceptedExtensions) {
    const validationResult = getMediaFileValidations(file, {
      maxFileSize: validations.maxFileSize,
      acceptedExtensions: validations.acceptedExtensions,
    });

    if (validationResult) {
      const errorMessage = validationResult.message;
      if (validationResult.isRequired) {
        // Required validation failed - block upload
        if (onValidationError) {
          onValidationError(errorMessage);
        } else {
          showAlert({
            title: validationResult.title,
            variant: 'danger',
          });
        }
        throw new Error(errorMessage);
      } else {
        // Optional validation failed - show dialog but allow continue
        return new Promise((resolve, reject) => {
          showDialog({
            title: validationResult.title,
            variant: 'warning',
            description: errorMessage,
            confirmButtonProps: {
              label: 'Yes, Continue',
              onClick: async () => {
                try {
                  const url = await performUpload(file, validations, onValidationError);
                  resolve(url);
                } catch (error) {
                  reject(error);
                }
              },
            },
            rejectButtonProps: {
              label: 'Select Different File',
              onClick: () => {
                reject(new Error('Upload cancelled by user'));
              },
            },
          });
        });
      }
    }
  }

  // Validate video-specific properties
  const isVideo = file.type.startsWith('video/');
  if (
    isVideo &&
    (validations?.maxDuration ||
      validations?.minDuration ||
      validations?.maxVideoDimensions ||
      validations?.minVideoDimensions)
  ) {
    try {
      const videoMeta = await getVideoMetadata(file);

      // Duration validation
      if (validations.maxDuration && videoMeta.duration > validations.maxDuration) {
        const errorMessage = `The video "${file.name}" is ${Math.round(
          videoMeta.duration
        )}s long, but maximum allowed is ${validations.maxDuration}s.`;
        if (onValidationError) {
          onValidationError(errorMessage);
        } else {
          showAlert({
            title: 'Video Duration Too Long',
            variant: 'danger',
          });
        }
        throw new Error(errorMessage);
      }

      if (validations.minDuration && videoMeta.duration < validations.minDuration) {
        const errorMessage = `The video "${file.name}" is ${Math.round(
          videoMeta.duration
        )}s long, but minimum required is ${validations.minDuration}s.`;
        if (onValidationError) {
          onValidationError(errorMessage);
        } else {
          showAlert({
            title: 'Video Duration Too Short',
            variant: 'danger',
          });
        }
        throw new Error(errorMessage);
      }

      // Dimension validation
      if (validations.maxVideoDimensions) {
        const { width: maxW, height: maxH } = validations.maxVideoDimensions;
        if (videoMeta.width > maxW || videoMeta.height > maxH) {
          const errorMessage = `The video "${file.name}" is ${videoMeta.width}x${videoMeta.height}, but maximum allowed is ${maxW}x${maxH}.`;
          if (onValidationError) {
            onValidationError(errorMessage);
          } else {
            showAlert({
              title: 'Video Dimensions Too Large',
              variant: 'danger',
            });
          }
          throw new Error(errorMessage);
        }
      }

      if (validations.minVideoDimensions) {
        const { width: minW, height: minH } = validations.minVideoDimensions;
        if (videoMeta.width < minW || videoMeta.height < minH) {
          const errorMessage = `The video "${file.name}" is ${videoMeta.width}x${videoMeta.height}, but minimum required is ${minW}x${minH}.`;
          if (onValidationError) {
            onValidationError(errorMessage);
          } else {
            showAlert({
              title: 'Video Dimensions Too Small',
              variant: 'danger',
            });
          }
          throw new Error(errorMessage);
        }
      }
    } catch (error) {
      logger.error(error);
      const errorMessage = `Unable to process video "${file.name}". Please ensure it's a valid video file.`;
      if (onValidationError) {
        onValidationError(errorMessage);
      } else {
        showAlert({
          title: 'Video Processing Error',
          variant: 'danger',
        });
      }
      throw new Error(errorMessage);
    }
  }

  // Validate image ad size (if specified)
  if (validations?.adSize && !isVideo) {
    const isValid = await validateImageFromPicker(file, validations);
    if (!isValid) {
      const errorMessage = `The file "${file.name}" does not match the selected ad-size dimensions.`;
      if (onValidationError) {
        onValidationError(errorMessage);
      } else {
        showAlert({
          title: 'Ad Size Dimensions Mismatch',
          variant: 'warning',
        });
      }
      throw new Error(errorMessage);
    }
  }

  // All validations passed, perform upload
  return performUpload(file, validations, onValidationError);
};

/**
 * Performs the actual file upload
 */
const performUpload = async (
  file: File,
  validations?: UploadValidationOptions,
  onValidationError?: (error: string) => void
): Promise<string> => {
  try {
    const mediaService = new MediaService();
    const response = await mediaService.uploadMedia(file, file.name);
    const url = response.downloadUrl || response.signedUrl;
    
    if (!url) {
      throw new Error('Upload response did not contain a valid URL');
    }
    
    return url;
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Failed to upload file. Please try again.';
    if (onValidationError) {
      onValidationError(errorMessage);
    } else {
      showAlert({
        title: 'Upload Failed',
        variant: 'danger',
      });
    }
    throw error;
  }
};

export const computeAspectRatioUpdates = async (
  galleryUrls: string[],
  imageAspectMap: Record<string, string>,
  signal: { cancelled: boolean }
): Promise<Record<string, string>> => {
  const urlsToProcess = galleryUrls.filter(url => !imageAspectMap[url]);
  if (urlsToProcess.length === 0 || signal.cancelled) return {};

  const updates: Record<string, string> = {};
  await Promise.all(
    urlsToProcess.map(async (url) => {
      if (signal.cancelled) return;
      try {
        const arNum = await computeImageAspectRatio(url);
        if (!signal.cancelled) {
          updates[url] = bucketAspectRatioLabel(arNum);
        }
      } catch (error) {
        console.error(`Failed to compute aspect ratio for ${url}:`, error);
      }
    })
  );

  return signal.cancelled ? {} : updates;
};

export const buildAspectRatioToUrlsMap = (
  galleryUrls: string[],
  imageAspectMap: Record<string, string>
): Map<string, string[]> => {
  const map = new Map<string, string[]>();
  galleryUrls.forEach(url => {
    const label = imageAspectMap[url] || 'N/A';
    const existing = map.get(label) || [];
    map.set(label, [...existing, url]);
  });
  return map;
};

export const shouldShowPreviewForPlacement = (
  placement: PlacementWithSelected,
  missingPlacementGroups: MissingPlacementGroup[] | undefined,
  remainingAspectRatios: string[] | undefined
): boolean => {
  if (!placement?.placementId) return false;
  
  const placementId = String(
    placement.placementId ?? 
    (placement as { placement_id?: string | number }).placement_id
  );
  
  const isInMissingGroups = missingPlacementGroups?.some(group =>
    group.placements.some(p => String(p.id) === placementId)
  );
  
  const hasMissingAspectRatio = 
    placement.aspectRatio && 
    remainingAspectRatios?.includes(placement.aspectRatio);
  
  return !isInMissingGroups && !hasMissingAspectRatio;
};

export interface ImageRemovalResult {
  newGallery: string[];
  newAssetUrls: string[];
  newPreviewUrl: string | undefined;
  newAssetUrl: string;
  updatedPlacementAssets: Array<{ placement_id: string | number; asset_url: string }>;
}

export const processImageRemoval = async (
  removeUrl: string,
  galleryUrls: string[],
  imageAspectMap: Record<string, string>,
  placementAspectRatioById: Map<string, number | null>,
  currentPlacementAssets: Array<{ placement_id: string | number; asset_url: string }>,
  currentAssetUrls: string[],
  selectedPreviewUrl: string | undefined,
  assetUrl: string | undefined,
  originalPlacementAssets?: Array<{ placement_id: string | number; asset_url: string }>
): Promise<ImageRemovalResult> => {
  const newGallery = galleryUrls.filter(u => !sameAssetUrl(u, removeUrl));
  const newAssetUrls = currentAssetUrls.filter(u => !sameAssetUrl(u, removeUrl));

  const urlToArNum = new Map<string, number | null>();
  newGallery.forEach(url => {
    urlToArNum.set(url, null);
  });

  await Promise.all(
    newGallery.map(url => ensureGalleryAspectRatio(url, urlToArNum))
  );

  const removedArNum = await computeImageAspectRatio(removeUrl);
  const carouselBest = chooseReplacementForAspectRatio(
    removedArNum,
    newGallery,
    urlToArNum
  );

  let newPreviewUrl: string | undefined;
  let newAssetUrl: string = assetUrl || '';
  
  if (selectedPreviewUrl !== undefined && sameAssetUrl(selectedPreviewUrl, removeUrl)) {
    newPreviewUrl = carouselBest || newGallery[0] || undefined;
  } else if (!selectedPreviewUrl && typeof assetUrl === 'string' && sameAssetUrl(assetUrl, removeUrl)) {
    newAssetUrl = carouselBest || '';
    newPreviewUrl = carouselBest || undefined;
  } else {
    newPreviewUrl = selectedPreviewUrl;
  }

  if (newGallery.length === 0) {
    newPreviewUrl = undefined;
    newAssetUrl = '';
  }

  const updatedPlacementAssets = updatePlacementAssetsAfterRemoval(
    removeUrl,
    newGallery,
    placementAspectRatioById,
    urlToArNum,
    currentPlacementAssets,
    originalPlacementAssets
  );

  return {
    newGallery,
    newAssetUrls,
    newPreviewUrl,
    newAssetUrl,
    updatedPlacementAssets,
  };
};

export interface MediaSelectionResult {
  uploadedUrl: string | null;
  uploadedUrls: string[];
  isNew: boolean;
  newAssetUrls: string[];
}

export const processMediaSelection = (
  mediaUrl: string | string[],
  currentAssetUrls: string[]
): MediaSelectionResult => {
  // Handle both single URL and array of URLs
  const uploadedUrls = Array.isArray(mediaUrl) ? mediaUrl : mediaUrl ? [mediaUrl] : [];

  // Filter valid URLs
  const validUrls = uploadedUrls.filter(url => url && typeof url === 'string');

  if (validUrls.length === 0) {
    return {
      uploadedUrl: null,
      uploadedUrls: [],
      isNew: false,
      newAssetUrls: currentAssetUrls,
    };
  }

  // Filter out URLs that are already in current assets
  const newUrls = validUrls.filter(url => !currentAssetUrls.includes(url));
  const isNew = newUrls.length > 0;
  const newAssetUrls = isNew ? [...currentAssetUrls, ...newUrls] : currentAssetUrls;

  return {
    uploadedUrl: validUrls[0], // First URL for backward compatibility
    uploadedUrls: validUrls,   // All URLs for multi-select support
    isNew,
    newAssetUrls,
  };
};

export interface GallerySyncResult {
  normalizedUrls: string[];
  shouldUpdate: boolean;
}

/** True when both lists represent the same set of assets (order ignored; URLs matched with sameAssetUrl). */
const galleriesMatchByAsset = (galleryUrls: string[], normalizedUrls: string[]): boolean => {
  if (galleryUrls.length !== normalizedUrls.length) return false;
  const used = normalizedUrls.map(() => false);
  for (const u of galleryUrls) {
    const idx = normalizedUrls.findIndex((v, i) => !used[i] && sameAssetUrl(u, v));
    if (idx === -1) return false;
    used[idx] = true;
  }
  return true;
};

export const checkGallerySync = (
  galleryUrls: string[],
  assetUrl: string | string[] | undefined | null
): GallerySyncResult => {
  const normalizedUrls = normalizeAssetUrl(assetUrl);

  return {
    normalizedUrls,
    shouldUpdate: !galleriesMatchByAsset(galleryUrls, normalizedUrls),
  };
};

export const determinePreviewUrl = (
  normalizedUrls: string[],
  currentPreviewUrl: string | undefined
): string | undefined => {
  if (normalizedUrls.length === 0) {
    return undefined;
  }

  if (normalizedUrls.length > 0 && !currentPreviewUrl) {
    return normalizedUrls[0];
  }

  if (currentPreviewUrl) {
    const match = normalizedUrls.find(u => sameAssetUrl(u, currentPreviewUrl));
    if (match) {
      return match;
    }
  }

  return normalizedUrls[0];
};
