import { useEffect, useMemo, useState, useCallback, useRef } from 'react';
import { useFormikContext } from 'formik';
import { useRouter } from 'next/router';
import { Tooltip, Typography } from 'shyftlabs-dsl';
import { TriangleAlert, X } from 'lucide-react';
import { showAlert } from '@/redux/actions';
import Field from '@/components/field/field.component';
import styles from '../styles/studio-upload-media-panel.module.scss';
import { PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { flattenPlacementData } from '../../ad-item/helper/social-ad-item-form.helper';
import {
  buildMissingPlacementGroups,
  assignImageByAspectRatio,
  computePlacementAspectRatioById,
  normalizeAssetUrl,
  sameAssetUrl,
  computeImageAspectRatio,
  findPlacementsByAspectRatio,
  getImageDimensionsAndAspectRatio,
  batchAssignImagesToPlacements,
} from '../helpers/creative-studio.helper';
import { buildPlacementImagesMap } from '../../helpers/unified-placement-form-v2.helper';
import { isUnifiedAudioAdType, isUnifiedVideoLikeAdType } from '../../helpers/constants';
import {
  computeAspectRatioUpdates,
  buildAspectRatioToUrlsMap,
  shouldShowPreviewForPlacement,
  processImageRemoval,
  checkGallerySync,
  determinePreviewUrl,
} from '../helpers/creative-upload.helper';
import { FormValues, PlacementAssetItem } from '../types/placement-form-v2.type';
import UnifiedPlacementFormV2 from '../../common/unified-placement-form-v2/unified-placement-form-v2.component';
import UnifiedTargetingFormField from '../../common/unified-taregting-form-field/unified-taregting-form-field.component';
import { useCreativeStudioContext } from '../context/creative-studio.context';
import MissingPlacementsNotice from './missing-placements-notice.component';
import PlacementMediaPicker from './placement-media-picker.component';
import SocialCreativeCarousel from './social-creative-carousel.component';

interface PlacementAsset {
  placement_id: string | number;
  asset_url: string;
}

const UploadMediaPanel: React.FC = () => {
  const { data, actions } = useCreativeStudioContext();
  const router = useRouter();
  const { initialValues } = useFormikContext<FormValues>();
  const isEditMode = router.pathname.includes('edit');
  const mediaPickerRef = useRef<{ resetInputField: () => void } | null>(null);

  if (!data || !actions) {
    throw new Error('CreativeStudioContext data and actions are required');
  }

  const {
    assetUrl,
    socialPlacements,
    selectedPlacementsDetailed,
    adType,
    remainingAspectRatios,
    allPlacements: contextAllPlacements,
    channelLogoMap: contextChannelLogoMap,
    setFieldValue,
    values,
  } = data;

  // Store original placement assets from API (for edit mode restoration)
  const originalPlacementAssets = useRef<Array<{ placement_id: string | number; asset_url: string }>>([]);
  // Track latest placement assets to avoid stale Formik state on rapid uploads
  // Initialize with current Formik values
  const latestPlacementAssets = useRef<PlacementAssetItem[]>(
    Array.isArray(values?.placementAsset) ? values.placementAsset : [],
  );

  useEffect(() => {
    if (isEditMode && initialValues?.placementAsset && Array.isArray(initialValues.placementAsset)) {
      originalPlacementAssets.current = initialValues.placementAsset.map(asset => ({
        placement_id: asset.placement_id,
        asset_url: asset.asset_url,
      }));
      // Initialize ref with original data in edit mode
      if (latestPlacementAssets.current.length === 0) {
        latestPlacementAssets.current = initialValues.placementAsset;
      }
    }
  }, [isEditMode, initialValues?.placementAsset]);

  const { setAssetUrl, onUpdateSelectedPlacement, onUpdateBatchPlacements } = actions;

  const resolvedChannels = socialPlacements?.channels || [];
  // Local creative asset gallery (syncs with Formik assetUrl)
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [selectedPreviewUrl, setSelectedPreviewUrl] = useState<string | undefined>(undefined);
  // Track if preview URL was manually set (to prevent auto-reset)
  const manuallySetPreviewUrl = useRef<string | undefined>(undefined);
  // Track if preview came from placement click in edit mode (to show raw image without AR filtering)
  const isPreviewFromPlacementClick = useRef<boolean>(false);
  // Local mapping: image URL -> normalized/bucketed aspect ratio label
  const [imageAspectMap, setImageAspectMap] = useState<Record<string, string>>({});

  // Use common allPlacements from context, fallback to local calculation
  const allPlacements = useMemo(
    () => contextAllPlacements || flattenPlacementData(resolvedChannels),
    [resolvedChannels, contextAllPlacements],
  );

  const missingPlacementGroups = useMemo(
    () =>
      buildMissingPlacementGroups(
        selectedPlacementsDetailed,
        values,
        allPlacements || [],
        remainingAspectRatios,
        contextChannelLogoMap,
      ),
    [selectedPlacementsDetailed, values, allPlacements, remainingAspectRatios, contextChannelLogoMap],
  );

  const placementAspectRatioById = useMemo(
    () => computePlacementAspectRatioById(selectedPlacementsDetailed, allPlacements || []),
    [selectedPlacementsDetailed, allPlacements],
  );

  // Keep image URL -> AR label mapping up to date when gallery changes
  useEffect(() => {
    const signal = { cancelled: false };
    const updateAspectRatios = async () => {
      const updates = await computeAspectRatioUpdates(galleryUrls, imageAspectMap, signal);
      if (!signal.cancelled && Object.keys(updates).length > 0) {
        setImageAspectMap(prev => ({ ...prev, ...updates }));
      }
    };
    void updateAspectRatios();
    return () => {
      signal.cancelled = true;
    };
  }, [galleryUrls]);

  // Derived grouping: AR label -> URLs
  const aspectRatioToUrls = useMemo(
    () => buildAspectRatioToUrlsMap(galleryUrls, imageAspectMap),
    [galleryUrls, imageAspectMap],
  );

  // Determine the aspect ratio label for the currently selected preview image
  const selectedPreviewAspectLabel = useMemo(() => {
    if (!selectedPreviewUrl) return undefined;
    for (const [label, urls] of Array.from(aspectRatioToUrls)) {
      if (urls?.some(u => sameAssetUrl(u, selectedPreviewUrl))) return label;
    }
    return undefined;
  }, [selectedPreviewUrl, aspectRatioToUrls]);

  // Helper: assign image to placements matching target AR (respecting tolerance)
  const handleAssignImageByAspectRatio = (imageUrl: string, targetAspectRatioNum: number | null) => {
    assignImageByAspectRatio(
      imageUrl,
      targetAspectRatioNum,
      selectedPlacementsDetailed,
      placementAspectRatioById,
      values,
      setFieldValue,
      (message: string) => showAlert({ title: message, variant: 'warning' }),
      allPlacements || [],
    );
  };

  // Remove an image from creative assets and update previews for affected placements
  const handleRemoveImageFromGallery = async (removeUrl: string) => {
    if (!setFieldValue) {
      return;
    }

    if (!galleryUrls.some(u => sameAssetUrl(u, removeUrl))) {
      return;
    }

    try {
      const currentAssetUrls = normalizeAssetUrl(values?.assetUrl);
      // Use ref for latest placement assets to avoid stale state
      const currentPlacementAssets = [...latestPlacementAssets.current];

      const result = await processImageRemoval(
        removeUrl,
        galleryUrls,
        imageAspectMap,
        placementAspectRatioById,
        currentPlacementAssets,
        currentAssetUrls,
        selectedPreviewUrl,
        assetUrl,
        isEditMode ? originalPlacementAssets.current : undefined,
      );

      // Do not call setGalleryUrls here. The gallery sync effect below derives thumbnails from
      // Formik assetUrl + placementAsset. Updating gallery before Formik commits caused the effect
      // to re-add removed URLs (stale combinedUrls), so the X button appeared to do nothing.

      setFieldValue('assetUrl', result.newAssetUrls);

      setSelectedPreviewUrl(result.newPreviewUrl);
      if (result.newAssetUrl !== assetUrl) {
        setAssetUrl(result.newAssetUrl);
      }

      // Always persist placementAsset after removal. Skipping when JSON matched could leave stale
      // asset_url rows (e.g. same length / key order), so the gallery sync kept removed URLs.
      latestPlacementAssets.current = result.updatedPlacementAssets;
      setFieldValue('placementAsset', result.updatedPlacementAssets);

      // Check which placements were removed (no longer have images assigned)
      const currentPlacementIds = new Set(currentPlacementAssets.map(a => String(a.placement_id)));
      const updatedPlacementIds = new Set(result.updatedPlacementAssets.map(a => String(a.placement_id)));
      const removedPlacementIds = Array.from(currentPlacementIds).filter(id => !updatedPlacementIds.has(id));

      // Uncheck placements that no longer have images
      if (removedPlacementIds.length > 0 && onUpdateBatchPlacements) {
        const placementsToRemove = selectedPlacementsDetailed.filter(p =>
          removedPlacementIds.includes(String(p.placementId)),
        );
        if (placementsToRemove.length > 0) {
          onUpdateBatchPlacements(placementsToRemove, 'remove');
        }
      }

      // Reset the media picker input field to allow re-uploading the same file
      if (mediaPickerRef.current) {
        mediaPickerRef.current.resetInputField();
      }
    } catch (error) {
      console.error('Error removing image from gallery:', error);
      showAlert({
        title: 'Failed to remove image. Please try again.',
        variant: 'warning',
      });
    }
  };

  const applySelectedImageToPlacements = useCallback(
    async (imageUrl: string) => {
      if (!setFieldValue || !imageUrl || selectedPlacementsDetailed.length === 0) return;

      try {
        const targetArNum = await computeImageAspectRatio(imageUrl);
        if (targetArNum === null) {
          showAlert({
            title: 'Unable to determine image aspect ratio. Please try another image.',
            variant: 'warning',
          });
          return;
        }
        handleAssignImageByAspectRatio(imageUrl, targetArNum);
      } catch (error) {
        console.error('Error applying image to placements:', error);
        showAlert({
          title: 'Failed to apply image to placements. Please try again.',
          variant: 'warning',
        });
      }
    },
    [setFieldValue, selectedPlacementsDetailed, handleAssignImageByAspectRatio],
  );

  // Sync gallery with Formik assetUrl field and placementAsset URLs (for edit mode)
  useEffect(() => {
    const assetUrls = normalizeAssetUrl(values?.assetUrl);

    const placementAssetUrls: string[] = [];
    if (Array.isArray(values?.placementAsset)) {
      values.placementAsset.forEach((asset: { asset_url?: string }) => {
        if (asset?.asset_url && typeof asset.asset_url === 'string' && asset.asset_url.trim()) {
          if (!placementAssetUrls.includes(asset.asset_url)) {
            placementAssetUrls.push(asset.asset_url);
          }
        }
      });
    }

    const combinedUrls = Array.from(new Set([...assetUrls, ...placementAssetUrls]));

    const { normalizedUrls, shouldUpdate } = checkGallerySync(galleryUrls, combinedUrls);

    if (shouldUpdate) {
      setGalleryUrls(normalizedUrls);
    }

    // Don't auto-reset if preview URL was manually set and is still valid
    if (manuallySetPreviewUrl.current && selectedPreviewUrl === manuallySetPreviewUrl.current) {
      // Check if the manually set URL is still valid (exists in placement assets or gallery)
      const placementImagesMap = buildPlacementImagesMap(values?.placementAsset);
      const manual = manuallySetPreviewUrl.current;
      const isInPlacementAssets = Object.values(placementImagesMap).some(u => u && sameAssetUrl(u, manual));
      const isInGallery = normalizedUrls.some(u => sameAssetUrl(u, manual));

      if (isInPlacementAssets || isInGallery) {
        return; // Keep the manually set URL
      }
      // If no longer valid, clear the manual flag
      manuallySetPreviewUrl.current = undefined;
    }

    const previewUrl = determinePreviewUrl(normalizedUrls, selectedPreviewUrl);
    if (previewUrl !== selectedPreviewUrl) {
      setSelectedPreviewUrl(previewUrl);
      manuallySetPreviewUrl.current = undefined; // Clear manual flag if auto-reset
      isPreviewFromPlacementClick.current = false; // Reset flag on auto-reset
    }
    // Remove galleryUrls from dependencies to prevent circular updates
  }, [values?.assetUrl, selectedPreviewUrl, values?.placementAsset]);

  // Handler to update both assetUrl and per-placement assets on upload
  const handleMediaSelect = async (
    mediaUrl: string | string[],
    dimensionHints?: Record<string, { width: number; height: number }>,
  ) => {
    if (!setFieldValue) return;

    // Capture at start so async work uses stable refs (avoids stale closure on 2nd+ upload)
    const selectedPlacements = selectedPlacementsDetailed;
    const placementArById = placementAspectRatioById;
    const placementsAll = allPlacements ?? [];
    // Use ref for latest placement assets to avoid stale Formik state on rapid uploads
    const currentPlacementAssets = [...latestPlacementAssets.current];

    try {
      const currentAssetUrls = normalizeAssetUrl(values?.assetUrl);

      // Handle both single and multiple image uploads
      const uploadedUrls = Array.isArray(mediaUrl) ? mediaUrl : [mediaUrl];

      // Filter out any URLs that are already in the gallery
      const newUrls = uploadedUrls.filter(url => !currentAssetUrls.includes(url));

      if (newUrls.length === 0) return;

      // Update assetUrl field with all images
      const updatedAssetUrls = [...currentAssetUrls, ...newUrls];
      setFieldValue('assetUrl', updatedAssetUrls);

      // Set preview to the first newly uploaded image
      isPreviewFromPlacementClick.current = false;
      setSelectedPreviewUrl(newUrls[0]);

      // Batched assignment: compute dimensions/AR once per image, merge all into one map, single setFieldValue
      let mergedPlacementAsset = currentPlacementAssets;

      if (selectedPlacements.length > 0) {
        const images: Array<{
          imageUrl: string;
          targetAspectRatioNum: number | null;
          imageDimensions: { width: number; height: number } | null;
        }> = [];
        const urlsWithNoDimensions: string[] = [];

        for (const url of newUrls) {
          const hint = dimensionHints?.[url];
          const data = await getImageDimensionsAndAspectRatio(url, hint);
          if (!data) {
            urlsWithNoDimensions.push(url);
          }
          images.push({
            imageUrl: url,
            targetAspectRatioNum: data?.aspectRatioNum ?? null,
            imageDimensions: data ? { width: data.width, height: data.height } : null,
          });
        }

        if (urlsWithNoDimensions.length > 0) {
          showAlert({
            title: 'Unable to determine aspect ratio for one or more images.',
            variant: 'warning',
          });
        }

        const batchResult = batchAssignImagesToPlacements(
          currentPlacementAssets,
          images,
          selectedPlacements,
          placementArById,
          placementsAll.length > 0 ? placementsAll : undefined,
        );
        mergedPlacementAsset = batchResult.mergedPlacementAsset;
        // Do not show the no-match alert on upload: assignment still runs and matching images are assigned.
        // Non-matching images remain in the gallery for the user to use. Showing the alert here caused false
        // positives on 2nd and subsequent uploads (same valid image reported as wrong dimensions).
      }

      // NEW: Auto-select placements based on uploaded image aspect ratio; start from batched result
      const allAvailablePlacements = flattenPlacementData(resolvedChannels);
      const allNewMatchingPlacements: PlacementWithSelected[] = [];
      const placementAssetMap = new Map(mergedPlacementAsset.map(a => [String(a.placement_id), a]));

      for (const uploadedUrl of newUrls) {
        const matchingPlacements = await findPlacementsByAspectRatio(
          uploadedUrl,
          allAvailablePlacements,
          dimensionHints?.[uploadedUrl],
        );

        const newMatchingPlacements = matchingPlacements.filter(
          mp => !selectedPlacements.some(sp => sp.placementId === mp.placementId),
        );

        newMatchingPlacements.forEach(placement => {
          if (!allNewMatchingPlacements.some(p => p.placementId === placement.placementId)) {
            allNewMatchingPlacements.push(placement);
          }

          const placementId = String(placement.placementId);
          if (!placementAssetMap.has(placementId)) {
            placementAssetMap.set(placementId, {
              placement_id: placementId,
              asset_url: uploadedUrl,
            });
          }
        });
      }

      // Single final update: batched assignments + any new placement assignments
      const finalPlacementAssets = Array.from(placementAssetMap.values());
      latestPlacementAssets.current = finalPlacementAssets; // Update ref immediately
      setFieldValue('placementAsset', finalPlacementAssets);
      // Force immediate rebuild of placementImages in child component
      setFieldValue('lastUpdated', Date.now());

      if (allNewMatchingPlacements.length > 0 && onUpdateBatchPlacements) {
        onUpdateBatchPlacements(allNewMatchingPlacements, 'add');
      }
      // #endregion
    } catch (error) {
      console.error('Error handling media selection:', error);
      showAlert({
        title: 'Failed to process uploaded images. Please try again.',
        variant: 'warning',
      });
    }
  };

  const handleShowPreviewForPlacement = useMemo(
    () => (placement: PlacementWithSelected) =>
      shouldShowPreviewForPlacement(placement, missingPlacementGroups, remainingAspectRatios),
    [missingPlacementGroups, remainingAspectRatios],
  );

  // Handler for removing image from gallery
  const handleRemoveImageClick = (e: React.MouseEvent<HTMLButtonElement>, url: string) => {
    e.preventDefault();
    e.stopPropagation();
    void handleRemoveImageFromGallery(url);
  };

  // Handler for selecting and applying gallery image
  const handleGalleryImageClick = async (url: string) => {
    isPreviewFromPlacementClick.current = false; // Reset flag when clicking gallery image
    setSelectedPreviewUrl(url);
    await applySelectedImageToPlacements(url);
  };

  // Handler for when a placement is clicked - show its associated raw image in preview directly
  const handlePlacementClick = useCallback(
    (placement: PlacementWithSelected) => {
      // if (!isEditMode) {
      //   return;
      // }

      // Get the raw image URL directly from placementAsset (no gallery manipulation)
      const placementAssets = Array.isArray(values?.placementAsset) ? values.placementAsset : [];
      const assetItem: PlacementAsset | undefined = placementAssets.find(
        (a: PlacementAsset) => String(a.placement_id) === String(placement.placementId),
      );

      const imageUrl = assetItem?.asset_url;

      if (imageUrl) {
        // Mark this as manually set to prevent auto-reset and show raw image directly in preview
        manuallySetPreviewUrl.current = imageUrl;
        isPreviewFromPlacementClick.current = true; // Track that this came from placement click
        setSelectedPreviewUrl(imageUrl);
      }
    },
    [isEditMode, values?.placementAsset],
  );

  return (
    <div className={styles.container}>
      <div className={styles.gridContainer}>
        <Field
          label="Creative Asset"
          required
          moreInfo="Uploaded Creatives will be automatically mapped with the right placements"
        >
          <PlacementMediaPicker
            ref={mediaPickerRef}
            contentUrl={undefined}
            onMediaSelect={handleMediaSelect}
            mediaType="image"
            multiple
            currentCount={galleryUrls.length}
            maxFiles={20}
          />
          {/* Local gallery thumbnails - does not affect Formik */}
          {galleryUrls.length > 0 && (
            <div className={styles.galleryContainer}>
              {galleryUrls.map(url => (
                <div
                  key={url}
                  onClick={() => handleGalleryImageClick(url)}
                  className={`${styles.galleryThumbnail} ${styles.thumbnailWrapper} ${
                    selectedPreviewUrl === url ? styles.selected : ''
                  }`}
                  title={url}
                >
                  <img src={url} alt="thumb" className={styles.galleryImage} />
                  <button
                    type="button"
                    aria-label="Remove image"
                    onClick={e => handleRemoveImageClick(e, url)}
                    className={styles.deleteThumbButton}
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </Field>
        <div className={styles.bestPracticesContainer}>
          <Typography variant="body-bold">Best Practices</Typography>
          <ul>
            <li>
              <Typography variant="body-regular">
                Use high-resolution files for best rendering quality. Preferred sizes are - 1080×1080 (1:1), 1080×1920
                (9:16), 1080×1350 (4:5), and so on. Please carefully review the preferred size mentioned with each
                placement below.
              </Typography>
            </li>
            <li>
              <Typography variant="body-regular">
                Ensure your creative matches the aspect ratio recommended for your selected placements.
              </Typography>
            </li>
            <li>
              <Typography variant="body-regular">
                For Facebook and Instagram, you can choose different creatives as per the placements with text
                variations to improve Ad delivery.
              </Typography>
            </li>
          </ul>
        </div>
      </div>
      <div className={styles.contentContainer}>
        <div className={styles.placementSection}>
          <div className={styles.sectionHeader}>
            <Typography variant="body-semibold">Placement Selection</Typography>
          </div>
          <UnifiedPlacementFormV2
            data={{
              channels: resolvedChannels,
              selectedPlacements: selectedPlacementsDetailed,
              disableUnselected: selectedPlacementsDetailed.length > 0,
              forceSelected: selectedPlacementsDetailed.length > 0,
              missingPlacementGroups,
              remainingAspectRatios,
              availableImages: galleryUrls,
              aspectRatioToUrls: Object.fromEntries(aspectRatioToUrls),
              latestPlacementAssetsRef: latestPlacementAssets,
            }}
            actions={{
              updateSelectedPlacement: onUpdateSelectedPlacement ?? (() => {}),
              updateBatchPlacements: onUpdateBatchPlacements ?? (() => {}),
              showPreviewForPlacement: handleShowPreviewForPlacement,
              onPlacementClick: handlePlacementClick,
            }}
          />
        </div>

        <div className={styles.previewSection}>
          <div className={styles.sectionHeader}>
            <Typography variant="body-semibold">Preview</Typography>
          </div>
          <div className={styles.previewContainer}>
            <SocialCreativeCarousel
              images={selectedPreviewUrl ? [selectedPreviewUrl] : normalizeAssetUrl(assetUrl)}
              selectedPlacements={[]}
              format={
                isUnifiedVideoLikeAdType(adType) ? 'VIDEO' : isUnifiedAudioAdType(adType) ? 'AUDIO' : 'IMAGE'
              }
              adType={adType}
              unifiedCreativeSizes={
                isPreviewFromPlacementClick.current && isEditMode
                  ? [] // In edit mode, when clicking placement, pass empty to prevent AR styling
                  : undefined
              }
              selectedCreativeSizes={
                isPreviewFromPlacementClick.current && isEditMode
                  ? [] // In edit mode, when clicking placement, show raw image without AR filtering
                  : selectedPreviewAspectLabel
                  ? [selectedPreviewAspectLabel]
                  : []
              }
            />
          </div>
        </div>
      </div>

      {/* Missing Placements Section */}
      {missingPlacementGroups && missingPlacementGroups.length > 0 && (
        <UnifiedTargetingFormField
          header={{
            title: 'Missing Assets',
            icon: (
              <Tooltip title="The following placements lack creatives. Please create a new one.">
                <TriangleAlert />
              </Tooltip>
            ),
            type: 'warning',
            subtitle: 'The following placements lack creatives. Please create a new one.',
          }}
          defaultOpen
          actionable={false}
          showFullHeight={true}
        >
          <MissingPlacementsNotice groups={missingPlacementGroups || []} />
        </UnifiedTargetingFormField>
      )}
    </div>
  );
};

export default UploadMediaPanel;
