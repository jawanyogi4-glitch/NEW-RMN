import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { Dialog } from '@/lib/material-ui';
import { CloseIcon, ImageIcon, UploadIcon } from '@/lib/icons';
import MediaService from '@/services/media/media.service';
import {
  normalizeAssetUrl,
  areAspectRatiosWithinTolerance,
  bucketAspectRatioLabel,
  AR_REL_TOLERANCE,
  aspectRatioToNumber,
} from '../../creative/helpers/creative-studio.helper';
import { uploadFileWithValidations } from '../../creative/helpers/creative-upload.helper';
import { EditPlacementModalProps, FormValues, CreativeAsset, PlacementAssetItem } from '../../creative/types/placement-form-v2.type';
import styles from './edit-placement-modal.module.scss';

const EditPlacementModal: React.FC<EditPlacementModalProps> = ({ open, onClose, data, actions }) => {
  const { placement, currentImage, availableImages = [] } = data;
  const { onImageSelect, onApplyChanges, onUpdateFormikValues } = actions;
  const [selectedImage, setSelectedImage] = useState<string>(currentImage || '');
  const [uploadError, setUploadError] = useState<string>('');
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState<number>(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { values } = useFormikContext<FormValues>();

  // Initialize selectedImage when modal opens or currentImage changes
  useEffect(() => {
    if (open && currentImage !== undefined) {
      setSelectedImage(currentImage || '');
      onImageSelect(currentImage || '');
    }
  }, [open, currentImage, onImageSelect]);

  // Helper function to add image to assetUrl array
  const addImageToCreativeAssets = (imageUrl: string) => {
    if (!onUpdateFormikValues || !imageUrl) return;

    const currentAssetUrls = normalizeAssetUrl(values?.assetUrl);

    if (!currentAssetUrls.includes(imageUrl)) {
      const newAssetUrls = [...currentAssetUrls, imageUrl];
      onUpdateFormikValues('assetUrl', newAssetUrls);
    }
  };

  // Get all images from props (parent provides AR-filtered list)
  const creativeAssets = useMemo<CreativeAsset[]>(() => {
    const allImageUrls = Array.from(new Set(availableImages)).filter((url): url is string => Boolean(url));

    return allImageUrls.map((url, index) => ({
      id: `asset-${index}`,
      url,
    }));
  }, [availableImages, refreshKey]);

  const handleImageSelect = (imageUrl: string) => {
    setSelectedImage(imageUrl);
    onImageSelect(imageUrl);
  };

  const handleUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setUploadError('');
    setIsUploading(true);

    try {
      // Use common upload function - no file validations to match studio-upload-media-panel behavior
      // Only aspect ratio validation is performed after upload
      const newImageUrl = await uploadFileWithValidations(
        file,
        undefined, // No file validations - matches studio upload behavior
        (errorMessage) => {
          setUploadError(errorMessage);
        }
      );

      // Add the new uploaded image to creative assets
      addImageToCreativeAssets(newImageUrl);

      // Check if uploaded image matches placement's aspect ratio and auto-select it
      if (placement && placement.aspectRatio && placement.aspectRatio !== 'N/A' && placement.aspectRatio !== 'Multiple') {
        try {
          const mediaService = new MediaService();
          const dimensions = await mediaService.getImageDimensionFromURL(newImageUrl);
          
          if (dimensions && dimensions.width && dimensions.height) {
            const imageAspectRatio = dimensions.width / dimensions.height;
            // Convert placement aspect ratio string (e.g., "9:16") to number using same helper as creative-studio
            const placementAspectRatio = aspectRatioToNumber(placement.aspectRatio);
            
            if (placementAspectRatio === null) {
              // If we can't parse the placement aspect ratio, skip validation
              setSelectedImage(newImageUrl);
              onImageSelect(newImageUrl);
              setUploadError('');
            } else {
              // Check if aspect ratios match (within tolerance) - using same tolerance as creative-studio
              if (areAspectRatiosWithinTolerance(placementAspectRatio, imageAspectRatio, AR_REL_TOLERANCE)) {
                // Automatically select the uploaded image
                setSelectedImage(newImageUrl);
                onImageSelect(newImageUrl);
                // Clear any previous errors
                setUploadError('');
              } else {
                // Aspect ratio doesn't match - show error message with formatted aspect ratio
                const imageArLabel = bucketAspectRatioLabel(imageAspectRatio);
                setUploadError(
                  `The uploaded image aspect ratio (${imageArLabel}) does not match the required ` +
                    `aspect ratio (${placement.aspectRatio}) for this placement. Please upload an image with the correct aspect ratio.`
                );
              }
            }
          }
        } catch (error) {
          console.error('Failed to check image aspect ratio:', error);
          setUploadError('Failed to validate image aspect ratio. Please try again.');
        }
      }

      // Force refresh to show the new image
      setRefreshKey(prev => prev + 1);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      if (!setUploadError || setUploadError.toString().includes(errorMessage)) {
        // Error already set by uploadFileWithValidations
      } else {
        setUploadError(`Failed to upload image: ${errorMessage}. Please try again.`);
      }
      console.error('Upload error:', error);
    } finally {
      setIsUploading(false);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleApplyChanges = () => {
    if (!placement || !onUpdateFormikValues) {
      onApplyChanges(selectedImage);
      onClose();
      return;
    }

    const placementAssets: PlacementAssetItem[] = Array.isArray(values?.placementAsset)
      ? [...values.placementAsset]
      : [];
    const placementId = placement.placementId;
    const existingIndex = placementAssets.findIndex(
      (asset): asset is PlacementAssetItem => asset && String(asset.placement_id) === String(placementId),
    );

    const newAsset: PlacementAssetItem = {
      placement_id: placementId,
      asset_url: selectedImage,
    };

    if (existingIndex >= 0) {
      placementAssets[existingIndex] = { ...placementAssets[existingIndex], asset_url: selectedImage };
    } else {
      placementAssets.push(newAsset);
    }

    onUpdateFormikValues<PlacementAssetItem[]>('placementAsset', placementAssets);
    onApplyChanges(selectedImage);
    onClose();
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="lg"
      fullWidth
      scroll="paper"
      aria-labelledby="edit-placement-title"
      aria-describedby="edit-placement-description"
      sx={{ zIndex: 9999 }}
    >
      <div className={styles.modal_container}>
        {/* Header */}
        <div className={styles.modal_header}>
          <Typography variant="h3-semibold" color={carterColors['text-900']}>
            Update Creative
          </Typography>
          <Button variant="tertiary" size="small" icon={<CloseIcon />} onClick={onClose} />
        </div>

        {/* Content */}
        <div className={styles.modal_content}>
          {/* Left Side - Image Grid (Grouped by Aspect Ratio) */}
          <div className={styles.placements_panel}>
            {/* Upload Section */}
            <div className={styles.search_upload_section}>
              <Button
                variant="primary"
                size="small"
                icon={<UploadIcon />}
                label={isUploading ? 'Uploading...' : 'Upload image'}
                onClick={handleUpload}
                disabled={isUploading || !placement}
                loading={isUploading}
              />
              {uploadError && <div className={styles.upload_error}>{uploadError}</div>}

            </div>

            {/* Hidden file input */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              className={styles.hidden_file_input}
            />

            {/* Creative Assets Grid */}
            <div className={styles.image_grid} role="list">
              {creativeAssets.map(asset => {
                const isSelected = selectedImage === asset.url;
                return (
                  <div
                    key={asset.id}
                    className={`${styles.image_grid_item} ${isSelected ? styles.selected : ''}`}
                    role="listitem"
                    onClick={() => handleImageSelect(asset.url)}
                  >
                    {/* Image */}
                    <div className={styles.grid_image_container}>
                      <img src={asset.url} alt="Creative asset" className={styles.grid_image} />
                      <div className={`${styles.no_image_placeholder} ${styles.hidden}`}>
                        <Typography variant="caption-regular" color={carterColors['text-400']}>
                          No Image
                        </Typography>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Show message if no assets */}
              {creativeAssets.length === 0 && (
                <div className={styles.no_assets_message}>
                  <Typography variant="body-regular" color={carterColors['text-500']}>
                    No uploaded images to support this placement. Upload an image in the Upload tab to get started.
                  </Typography>
                </div>
              )}
            </div>
          </div>

          {/* Right Side - Preview */}
          <div className={styles.preview_panel}>
            {/* Placement Header */}
            <div className={styles.platform_header}>
              <div className={styles.platform_info}>
                <div className={styles.platform_details}>
                  <Typography variant="body-semibold" color={carterColors['text-900']}>
                    {placement ? placement.placementName : 'Select a Placement'}
                  </Typography>
                  {placement && (
                    <Typography variant="caption-regular" color={carterColors['text-600']}>
                      {placement.platformName || placement.channelName || 'Unknown'} •{' '}
                      {placement.aspectRatio || 'N/A'}
                    </Typography>
                  )}
                </div>
              </div>
            </div>

            {/* Creative Preview */}
            <div className={styles.creative_preview_container}>
              {selectedImage ? (
                <div className={styles.preview_image_container}>
                  <img src={selectedImage} alt="Preview" className={styles.preview_image} />
                  <div className={`${styles.no_image_preview} ${styles.hidden}`}>
                    <div className={styles.no_image_icon}>
                      <ImageIcon size={24} />
                    </div>
                    <Typography variant="body-semibold" color={carterColors['text-600']}>
                      Failed to Load Image
                    </Typography>
                    <Typography variant="caption-regular" color={carterColors['text-500']}>
                      Please try uploading a different image
                    </Typography>
                  </div>
                </div>
              ) : (
                <div className={styles.no_image_preview}>
                  <ImageIcon size={48} />
                  <Typography variant="body-semibold" color={carterColors['text-600']}>
                    No Image Selected
                  </Typography>
                  <Typography variant="caption-regular" color={carterColors['text-500']}>
                    {placement
                      ? `Select an image for ${placement.placementName}`
                      : 'Select an image from the left to preview'}
                  </Typography>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className={styles.modal_footer}>
          <div className={styles.action_buttons}>
            <Button variant="tertiary" size="medium" label="Cancel" onClick={onClose} />
            <Button
              variant="primary"
              size="medium"
              label="Apply Change"
              onClick={handleApplyChanges}
              disabled={!selectedImage}
            />
          </div>
        </div>
      </div>
    </Dialog>
  );
};

export default EditPlacementModal;
