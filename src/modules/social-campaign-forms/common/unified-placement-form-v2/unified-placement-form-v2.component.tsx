import React, { useState, useMemo, useEffect } from 'react';
import { useFormikContext } from 'formik';
import { useRouter } from 'next/router';
import { SquarePen, TriangleAlert } from 'lucide-react';
import { CarterCheckbox, SearchInput, Typography, CarterAccordion, carterColors, Tooltip } from 'shyftlabs-dsl';
import { UnifiedPlacement } from 'types';
import { ChannelData, PlacementWithSelected } from '../../ad-item/helper/placement.types';
import { flattenPlacementData } from '../../ad-item/helper/social-ad-item-form.helper';
import {
  computeChannelSelectionState,
  computeChannelTogglePlacements,
  filterChannelsBySearch,
  buildPlacementImagesMap,
  filterAvailableImagesByAspectRatio,
  getPlacementSelectionState,
  computeEditModeChannelToggle,
  computeEditModePlacementToggle,
  formatPlacementName,
} from '../../helpers/unified-placement-form-v2.helper';
import { IUnifiedPlacementFormV2, FormValues, PlacementAssetItem } from '../../creative/types/placement-form-v2.type';
import {
  isHtmlTemplate,
  extractHtmlFromDataUrl,
  extractTemplateDimensions,
} from '../../creative/helpers/studio-template.helper';
import { useAdItemDetails } from '../../contexts/ad-item-details.provider';
import EditPlacementModal from './edit-placement-modal.component';
import styles from './unified-placement-form-v2.module.scss';

const TEMPLATE_PREVIEW_CONSTANTS = {
  CONTAINER_SIZE: 40,
  PADDING: 4,
  FALLBACK_SCALE: 0.2,
} as const;

const UnifiedPlacementFormV2: React.FC<IUnifiedPlacementFormV2> = ({ data, actions }) => {
  const router = useRouter();
  const {
    selectedPlacements = [],
    channels,
    availableImages = [],
    aspectRatioToUrls,
    isTemplateMode = false,
    latestPlacementAssetsRef,
  } = data;

  const { updateSelectedPlacement, updateBatchPlacements, showPreviewForPlacement, onPlacementClick } = actions;

  const [searchQuery, setSearchQuery] = useState('');
  const [expandedChannels, setExpandedChannels] = useState<Set<string>>(new Set());
  const [placementImages, setPlacementImages] = useState<Record<string, string>>({});
  const [editOpen, setEditOpen] = useState<boolean>(false);
  const [editPlacement, setEditPlacement] = useState<PlacementWithSelected | null>(null);
  const [editCurrentImage, setEditCurrentImage] = useState<string | undefined>(undefined);
  const [updateValues, setUpdateValues] = useState(0);
  const { setFieldValue, values, initialValues } = useFormikContext<FormValues>();
  const { adItem } = useAdItemDetails();
  const allPlacements = useMemo(() => flattenPlacementData(channels), [channels]);
  const isEditMode = useMemo(() => router.pathname.includes('edit'), [router.pathname]);
  const [initialSelectedIds, setInitialSelectedIds] = useState<Set<string | number>>(
    () => new Set(selectedPlacements.map(s => s.placementId)),
  );

  // In edit mode, filter placements to only show those from getUnifiedAdItem.inventory.placements
  const allowedPlacementIds = useMemo(() => {
    if (!isEditMode || !adItem?.inventory?.placements) return null;
    const ids = new Set<string | number>();
    adItem.inventory.placements.forEach((placement: UnifiedPlacement) => {
      if (placement.groupId) {
        ids.add(placement.groupId);
      }
    });
    return ids;
  }, [isEditMode, adItem?.inventory?.placements]);

  // Filter placements in edit mode to only show those from UnifiedAdItem
  const filteredPlacements = useMemo(() => {
    if (!isEditMode || !allowedPlacementIds) return allPlacements;
    return allPlacements.filter(p => allowedPlacementIds.has(p.placementId));
  }, [isEditMode, allPlacements, allowedPlacementIds]);

  useEffect(() => {
    if (!isEditMode && selectedPlacements.length > 0) {
      const newIds = new Set(selectedPlacements.map(s => s.placementId));
      setInitialSelectedIds(prev => (prev.size === 0 ? newIds : prev));
    }
  }, [selectedPlacements, isEditMode]);

  // In edit mode, use generatePlacements to determine selected state; otherwise use selectedPlacements
  const effectiveSelectedPlacements = useMemo(() => {
    if (!isEditMode) return selectedPlacements;
    const formValuesWithGeneratePlacements = values as FormValues & { generatePlacements?: (string | number)[] };
    const generatePlacements = Array.isArray(formValuesWithGeneratePlacements?.generatePlacements)
      ? formValuesWithGeneratePlacements.generatePlacements
      : [];
    const generatePlacementIds = new Set(generatePlacements.map((id: string | number) => String(id)));
    return filteredPlacements.filter(p => generatePlacementIds.has(String(p.placementId)));
  }, [
    isEditMode,
    selectedPlacements,
    (values as FormValues & { generatePlacements?: (string | number)[] })?.generatePlacements,
    filteredPlacements,
  ]);

  const filteredChannels = useMemo(
    () => filterChannelsBySearch(channels, filteredPlacements, searchQuery),
    [channels, filteredPlacements, searchQuery],
  );

  const getChannelSelectionState = (channel: ChannelData) =>
    computeChannelSelectionState(
      filteredPlacements,
      channel.channelName || undefined,
      effectiveSelectedPlacements,
      initialSelectedIds,
      isEditMode,
    );

  const handleChannelCheckboxChange = (channel: ChannelData, checked: boolean) => {
    if (isEditMode) {
      // In edit mode, update generatePlacements (checked state), keep placementAsset intact
      const channelPlacements = filteredPlacements.filter(p => p.channelName === channel.channelName);
      const formValuesWithGeneratePlacements = values as FormValues & { generatePlacements?: (string | number)[] };
      const generatePlacements = Array.isArray(formValuesWithGeneratePlacements?.generatePlacements)
        ? [...formValuesWithGeneratePlacements.generatePlacements]
        : [];
      const placementAssets = Array.isArray(values?.placementAsset) ? values.placementAsset : [];

      const { newGeneratePlacements, newPlacementAssets } = computeEditModeChannelToggle(
        channelPlacements,
        generatePlacements,
        placementAssets,
        placementImages,
        checked,
      );

      setFieldValue('generatePlacements', newGeneratePlacements);
      setFieldValue('placementAsset', newPlacementAssets);
      setUpdateValues(prev => prev + 1);
    } else {
      // In create mode, use the normal updateBatchPlacements
      const placements = computeChannelTogglePlacements(
        filteredPlacements,
        channel.channelName || undefined,
        selectedPlacements,
        initialSelectedIds,
        checked,
        isEditMode,
      );
      if (placements.length > 0)
        updateBatchPlacements(placements as unknown as PlacementWithSelected[], checked ? 'add' : 'remove');
    }
  };

  const toggleChannelExpansion = (channelName: string) => {
    setExpandedChannels(prev => {
      const next = new Set(prev);
      next.has(channelName) ? next.delete(channelName) : next.add(channelName);
      return next;
    });
  };

  useEffect(() => {
    // Use ref if available for immediate updates, otherwise fall back to Formik values
    const placementAssets = latestPlacementAssetsRef?.current ?? values?.placementAsset;
    const newPlacementImages = buildPlacementImagesMap(placementAssets);
    setPlacementImages(newPlacementImages);
  }, [
    values?.placementAsset,
    updateValues,
    (values as FormValues & { lastUpdated?: number })?.lastUpdated,
    latestPlacementAssetsRef,
    selectedPlacements, // Re-build when selectedPlacements changes (immediate after upload)
  ]);

  const renderPlacementItem = (placement: PlacementWithSelected) => {
    const formValuesWithGeneratePlacements = values as FormValues & { generatePlacements?: (string | number)[] };
    const generatePlacements = Array.isArray(formValuesWithGeneratePlacements?.generatePlacements)
      ? formValuesWithGeneratePlacements.generatePlacements
      : [];
    const placementAssets = Array.isArray(values?.placementAsset) ? values.placementAsset : [];
    const { isSelected, imageUrl, assetItem } = getPlacementSelectionState(
      placement,
      isEditMode,
      generatePlacements,
      selectedPlacements,
      placementAssets,
      placementImages,
    );

    const shouldShowPreview = showPreviewForPlacement ? showPreviewForPlacement(placement) : true;
    const isTemplate = isHtmlTemplate(imageUrl);
    const htmlContent = isTemplate ? extractHtmlFromDataUrl(imageUrl || '') || '' : '';
    const templateDimensions = isTemplate ? extractTemplateDimensions(htmlContent) : null;

    // Calculate scale to fit container (with padding)
    const availableSize = TEMPLATE_PREVIEW_CONSTANTS.CONTAINER_SIZE - TEMPLATE_PREVIEW_CONSTANTS.PADDING;
    const scale = templateDimensions
      ? Math.min(availableSize / templateDimensions.width, availableSize / templateDimensions.height, 1)
      : TEMPLATE_PREVIEW_CONSTANTS.FALLBACK_SCALE;

    const handlePlacementChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (isEditMode) {
        // In edit mode, update generatePlacements (checked state), keep placementAsset intact
        const { newGeneratePlacements, newPlacementAssets } = computeEditModePlacementToggle(
          placement,
          generatePlacements,
          placementAssets,
          imageUrl,
          e.target.checked,
        );

        setFieldValue('generatePlacements', newGeneratePlacements);
        setFieldValue('placementAsset', newPlacementAssets);
        setUpdateValues(prev => prev + 1);
      } else {
        // In create mode, use the normal updateSelectedPlacement
        updateSelectedPlacement(placement, e.target.checked ? 'add' : 'remove');
      }
    };

    const handlePlacementItemClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      // In edit mode, clicking on placement should show raw image in preview directly
      if (imageUrl && onPlacementClick) {
        onPlacementClick(placement);
      } else if (isSelected && onPlacementClick) {
        // In create mode, only allow clicking on selected placements
        onPlacementClick(placement);
      }
    };

    const handleEditClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      setEditCurrentImage(assetItem?.asset_url);
      setEditPlacement(placement);
      setEditOpen(true);
    };

    return (
      <div
        key={`${placement.placementId}-${updateValues}`}
        className={`${styles.placement_item} ${isSelected || (isEditMode && imageUrl) ? styles.clickable : ''}`}
        onClick={handlePlacementItemClick}
      >
        <CarterCheckbox
          checked={isSelected}
          onChange={handlePlacementChange}
          indeterminate={!imageUrl && !!values?.assetUrl && isSelected}
          onClick={e => e.stopPropagation()}
          variant={!imageUrl && !!values?.assetUrl && isSelected ? 'DANGER' : 'DEFAULT'}
        />

        <div className={styles.placement_preview}>
          {imageUrl && shouldShowPreview ? (
            isTemplate ? (
              <div
                className={styles.template_wrapper}
                style={{
                  width: templateDimensions?.width || 200,
                  height: templateDimensions?.height || 200,
                  transform: `translate(-50%, -50%) scale(${scale})`,
                  transformOrigin: 'center center',
                }}
              >
                <iframe
                  srcDoc={htmlContent}
                  title={`Template preview for ${placement.placementName}`}
                  className={styles.preview_template}
                  style={{
                    width: templateDimensions?.width ? `${templateDimensions.width}px` : '100%',
                    height: templateDimensions?.height ? `${templateDimensions.height}px` : '100%',
                  }}
                />
              </div>
            ) : (
              <img
                src={imageUrl}
                alt={`Preview for ${placement.placementName}`}
                className={styles.preview_image}
                onError={e => {
                  e.currentTarget.style.display = 'none';
                  const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                  if (placeholder) placeholder.style.display = 'flex';
                }}
                onLoad={e => {
                  e.currentTarget.style.display = 'block';
                  const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                  if (placeholder) placeholder.style.display = 'none';
                }}
              />
            )
          ) : imageUrl ? (
            <img
              src={imageUrl}
              alt={`Preview for ${placement.placementName}`}
              className={styles.preview_image}
              onError={e => {
                e.currentTarget.style.display = 'none';
                const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                if (placeholder) placeholder.style.display = 'flex';
              }}
              onLoad={e => {
                e.currentTarget.style.display = 'block';
                const placeholder = e.currentTarget.nextElementSibling as HTMLElement;
                if (placeholder) placeholder.style.display = 'none';
              }}
            />
          ) : (
            <div className={`${styles.no_image_placeholder} ${imageUrl ? styles.hidden : ''}`}>
              <Typography variant="caption-regular" color={carterColors['text-400']}>
                No Image
              </Typography>
            </div>
          )}
        </div>

        <div className={styles.placement_info}>
          <div className={styles.placement_name}>
            <Typography variant="body-regular">{formatPlacementName(placement.placementName)}</Typography>
          </div>
          <div className={styles.placement_details}>
            {!(isEditMode && editOpen) && (
              <div className={styles.aspect_ratio}>
                <Typography variant="caption-regular">{placement.aspectRatio || 'N/A'}</Typography>
              </div>
            )}
            <div className={styles.min_size}>
              <Typography variant="caption-regular">Prefered size {placement.dimensions || 'N/A'}</Typography>
            </div>
          </div>
        </div>
        <div className={styles.placement_actions}>
          {values?.assetUrl && isSelected && !imageUrl && (
            <Tooltip
              title={
                <div className={styles.aspect_ratio_tooltip}>
                  <TriangleAlert color={carterColors['yellow']} size={22} />
                  <div className={styles.aspect_ratio_tooltip_content}>
                    <Typography variant="body-semibold" color={carterColors['text-900']}>
                      Upload Error
                    </Typography>
                    <Typography variant="caption-regular" color={carterColors['text-700']}>
                      No compatible image is available for this placement
                    </Typography>
                  </div>
                </div>
              }
              placement="top"
              variant="warning"
            >
              <div className={styles.aspect_ratio_warning}>
                <Typography variant="caption-regular">
                  <TriangleAlert color={carterColors['yellow']} />
                </Typography>
              </div>
            </Tooltip>
          )}

          {(isEditMode || (!isEditMode && values?.assetUrl)) && !isTemplate && !isTemplateMode && (
            <button className={styles.edit_button} onClick={handleEditClick} type="button">
              <SquarePen color={carterColors['text-500']} size={12} />
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderChannelSection = (channel: ChannelData) => {
    if (!channel.channelName) return null;
    const isExpanded = expandedChannels.has(channel.channelName);
    const channelPlacements = filteredPlacements.filter(p => p.channelName === channel.channelName);
    // Don't render accordion if there are no placements to show
    if (channelPlacements.length === 0) return null;

    const channelSelectionState = getChannelSelectionState(channel);

    return (
      <CarterAccordion
        key={channel.channelName}
        title={
          <div className={styles.channel_header_content}>
            <CarterCheckbox
              checked={channelSelectionState.checked}
              indeterminate={channelSelectionState.indeterminate}
              disabled={!isEditMode && channelSelectionState.totalCount === 0}
              onChange={({ target }) => handleChannelCheckboxChange(channel, target.checked)}
              onClick={e => e.stopPropagation()}
            />

            <div className={styles.channel_info} onClick={e => e.stopPropagation()}>
              {'logoUrl' in channel && channel.logoUrl && (
                <div className={styles.logo_container}>
                  <img
                    src={channel.logoUrl}
                    alt={`${channel.channelName} logo`}
                    className={styles.channel_logo}
                    onError={e => {
                      e.currentTarget.style.display = 'none';
                      const fallback = e.currentTarget.nextElementSibling as HTMLElement;
                      if (fallback) fallback.style.display = 'inline';
                    }}
                  />
                </div>
              )}
              <div className={styles.channel_name}>
                <Typography variant="body-regular">{channel.channelName}</Typography>
              </div>
            </div>
          </div>
        }
        expanded={isExpanded}
        onClick={() => channel.channelName && toggleChannelExpansion(channel.channelName)}
        variant="secondary"
        backgroundColor={isExpanded ? carterColors['brand-100'] : carterColors.white}
        hoverColor={isExpanded ? carterColors['brand-100'] : carterColors.white}
        headerHeight={56}
        contentPadding={0}
        themeProps={{
          container: {
            className: styles.accordion_container,
          },
        }}
      >
        <div className={styles.placements_list}>{channelPlacements.map(renderPlacementItem)}</div>
      </CarterAccordion>
    );
  };

  // Get original image from initialValues (API data) for the placement being edited (for edit mode restoration)
  const originalPlacementImage = useMemo(() => {
    if (!isEditMode || !editPlacement) return null;
    // Get original from initialValues (API data), not current values
    const originalPlacementAssets = Array.isArray(initialValues?.placementAsset) ? initialValues.placementAsset : [];
    const originalAssetItem = originalPlacementAssets.find(
      a => String(a.placement_id) === String(editPlacement.placementId),
    );
    return originalAssetItem?.asset_url || null;
  }, [isEditMode, editPlacement, initialValues?.placementAsset]);

  // For edit modal, filter by aspect ratio + always include original image
  const filteredAvailableImages = useMemo(() => {
    const filtered = filterAvailableImagesByAspectRatio(
      aspectRatioToUrls,
      editPlacement,
      availableImages,
      filteredPlacements,
    );

    // In edit mode, always include the original image from API so user can revert
    if (isEditMode && originalPlacementImage && !filtered.includes(originalPlacementImage)) {
      return [originalPlacementImage, ...filtered];
    }

    return filtered;
  }, [aspectRatioToUrls, editPlacement, availableImages, filteredPlacements, isEditMode, originalPlacementImage]);

  const handleEditModalClose = () => setEditOpen(false);
  const handleImageSelect = (url: string) => setEditCurrentImage(url);
  const handleApplyChanges = () => {
    setFieldValue('lastUpdated', Date.now());
    setUpdateValues(prev => prev + 1);
  };
  const handleUpdateFormikValues = <T,>(field: string, value: T) => {
    setFieldValue(field, value);
    if (field === 'placementAsset' && Array.isArray(value)) {
      const newPlacementImages = buildPlacementImagesMap(value as PlacementAssetItem[]);
      setPlacementImages(prev => ({ ...prev, ...newPlacementImages }));
    }
  };

  return (
    <>
      <div className={styles.container}>
        <SearchInput onSearch={setSearchQuery} placeholder="Search Placements" className={styles.search_input} />

        <div className={styles.channels_container}>
          {filteredChannels.length > 0 ? (
            filteredChannels.map(renderChannelSection)
          ) : (
            <div className={styles.empty_state}>
              <div className={styles.empty_text}>
                <Typography variant="body-regular">
                  No placements selected. Choose from available placements.
                </Typography>
              </div>
            </div>
          )}
        </div>
      </div>

      {editOpen && (
        <EditPlacementModal
          open={editOpen}
          onClose={handleEditModalClose}
          data={{
            placement: editPlacement,
            currentImage: editCurrentImage,
            availableImages: filteredAvailableImages,
          }}
          actions={{
            onImageSelect: handleImageSelect,
            onApplyChanges: handleApplyChanges,
            onUpdateFormikValues: handleUpdateFormikValues,
          }}
        />
      )}
    </>
  );
};

export default UnifiedPlacementFormV2;
