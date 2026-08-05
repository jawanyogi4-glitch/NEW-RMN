import React, { useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import { Button, CarterInput, CarterRadioGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { CircularProgress } from '@/lib/material-ui';
import Field from '@/components/field/field.component';
import ConfigurableFormField from '@/components/configurable-form-field/configurable-form-field.component';
import FilePickerDropzone from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import MediaService from '@/services/media/media.service';
import { showAlert } from '@/redux/actions';
import logger from '@/common/logger';
import { formatFieldLabel } from '@/modules/social-campaign-forms/helpers/dsp-translation-field.helper';
import {
  applyCreativeSizeForAssetIndex,
  clearCreativeSizeForAssetIndex,
  EditableAssetTranslation,
  findDurationAsset,
  formatCreativeSizeFromDimensions,
  getOffsiteMediaUploadLabels,
  getOffsiteCurrentMediaUrlLabel,
  isAssetMediaUrlField,
  isImageCompanionAssetKey,
  resolveOffsitePrimaryAudioMediaUrl,
  toAssetFormKey,
} from '@/modules/social-campaign-forms/creative/helper/offsite-creative-form.helper';
import { isUnifiedAudioAdType, isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import styles from './offsite-creative-asset-field.module.scss';

type UploadMode = 'file' | 'url';

interface OffsiteCreativeAssetFieldProps {
  asset: EditableAssetTranslation;
  assets: EditableAssetTranslation[];
  formValues: Record<string, unknown>;
  value: unknown;
  onChange: (value: unknown) => void;
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void;
  errorMessage?: string;
  canEditAll: boolean;
  adType?: string;
}

const OffsiteCreativeAssetField: React.FC<OffsiteCreativeAssetFieldProps> = ({
  asset,
  assets,
  formValues,
  value,
  onChange,
  setFieldValue,
  errorMessage,
  canEditAll: _canEditAll,
  adType,
}) => {
  const mediaService = useMemo(() => new MediaService(), []);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploadMode, setUploadMode] = useState<UploadMode>('file');
  const [urlInput, setUrlInput] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const label = formatFieldLabel(asset.key);
  const rawUrl = typeof value === 'string' ? value.trim() : '';
  const uploadLabels = getOffsiteMediaUploadLabels(adType, asset.key);
  const isCompanionImage = isImageCompanionAssetKey(asset.key);
  const isVideoMedia =
    !isCompanionImage && (isUnifiedVideoLikeAdType(adType) || asset.key === 'videoUrl');
  const isAudioMedia = !isCompanionImage && (isUnifiedAudioAdType(adType) || asset.key === 'audioUrl');
  const currentUrl = isAudioMedia
    ? resolveOffsitePrimaryAudioMediaUrl(asset, assets, formValues, rawUrl)
    : rawUrl;
  const currentUrlLabel = getOffsiteCurrentMediaUrlLabel(adType, asset.key);
  const isImageMedia = !isVideoMedia && !isAudioMedia;
  const usesMediaDropzone = isAudioMedia || isVideoMedia;
  // `asset.isEditable` is already effective (canEditAll / accepted applied by the parent form).
  // Do not re-gate on canEditAll — Display/Yahoo media replacement must work when only the
  // media asset is editable.
  const showMediaUpload = isAssetMediaUrlField(asset) && asset.isEditable !== false;

  const syncCreativeSizeFromImageUrl = async (imageUrl: string) => {
    if (!isImageMedia) return;

    const trimmedUrl = imageUrl.trim();
    if (!trimmedUrl) {
      clearCreativeSizeForAssetIndex(assets, asset.index, setFieldValue);
      return;
    }

    try {
      const dims = await mediaService.getImageDimensionFromURL(trimmedUrl);
      if (!dims?.width || !dims?.height) return;
      applyCreativeSizeForAssetIndex(
        assets,
        asset.index,
        formatCreativeSizeFromDimensions(dims.width, dims.height),
        setFieldValue,
      );
    } catch (error) {
      logger.error(error);
    }
  };

  const syncAudioDurationFromUrl = async (audioUrl: string) => {
    if (!isAudioMedia) return;

    const durationAsset = findDurationAsset(assets, asset.index);
    if (!durationAsset) return;

    const durationFormKey = toAssetFormKey(durationAsset.index, durationAsset.key);
    const trimmedUrl = audioUrl.trim();
    if (!trimmedUrl) {
      setFieldValue(durationFormKey, '', false);
      return;
    }

    try {
      const response = await mediaService.getAudioMetadataFromUrl(trimmedUrl);
      if (response?.durationSeconds) {
        setFieldValue(durationFormKey, Number(response.durationSeconds).toFixed(0), false);
      }
    } catch (error) {
      logger.error(error);
    }
  };

  const applyMediaUrl = async (url: string) => {
    onChange(url);
    await syncCreativeSizeFromImageUrl(url);
    await syncAudioDurationFromUrl(url);
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      const response = await mediaService.uploadMedia(file);
      const uploadedUrl = response?.signedUrl?.split(' ').join('');
      if (!uploadedUrl) {
        showAlert({ title: 'Upload failed: empty URL returned', variant: 'danger' });
        return;
      }
      await applyMediaUrl(uploadedUrl);
    } catch (error) {
      logger.error(error);
      showAlert({ title: `Failed to upload ${uploadLabels.file.toLowerCase()}`, variant: 'danger' });
    } finally {
      setIsUploading(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  const handleDropzoneUpload = async (urls: string[]) => {
    const uploadedUrl = urls[0]?.trim();
    if (!uploadedUrl) return;
    await applyMediaUrl(uploadedUrl);
  };

  const handleApplyUrl = async () => {
    const trimmedUrl = urlInput.trim();
    if (!trimmedUrl) return;
    await applyMediaUrl(trimmedUrl);
    setUrlInput('');
  };

  if (!showMediaUpload) {
    return <ConfigurableFormField field={asset} value={value} onChange={onChange} errorMessage={errorMessage} />;
  }

  return (
    <Field label={label} required={asset.isEditable} errorMessage={errorMessage}>
      <div className={styles.upload_mode_toggle}>
        <CarterRadioGroup
          options={[
            { label: uploadLabels.file, value: 'file' },
            { label: uploadLabels.url, value: 'url' },
          ]}
          value={uploadMode}
          onValueChange={selected => {
            const mode = selected as UploadMode;
            setUploadMode(mode);
            if (mode === 'url') {
              setUrlInput(currentUrl || rawUrl);
            }
          }}
        />
      </div>

      {currentUrl && !usesMediaDropzone && (
        <div className={styles.preview_container}>
          <div className={styles.preview_image}>
            <Image src={currentUrl} alt={label} fill unoptimized />
          </div>
        </div>
      )}

      {uploadMode === 'file' ? (
        usesMediaDropzone ? (
          <FilePickerDropzone
            className={styles.media_dropzone}
            uploadOnSelect
            acceptTypes={uploadLabels.accept}
            secondaryTitle={
              isAudioMedia ? 'MP3 or AAC formats' : 'MP4, WebM, or MOV formats'
            }
            handleFileSelect={urls => void handleDropzoneUpload(urls)}
            assetPreview={{
              url: currentUrl,
              assetType: isAudioMedia ? 'audio' : 'video',
              onClear: () => void applyMediaUrl(''),
            }}
          />
        ) : (
          <div className={styles.upload_row}>
            <input
              ref={inputRef}
              type="file"
              accept={uploadLabels.accept}
              className={styles.hidden_input}
              onChange={handleFileSelect}
            />
            <Button
              size="small"
              variant="secondary"
              label={currentUrl ? uploadLabels.replace : uploadLabels.upload}
              disabled={isUploading}
              onClick={() => inputRef.current?.click()}
            />
            {isUploading && <CircularProgress size={20} />}
          </div>
        )
      ) : (
        <CarterInput
          value={urlInput}
          onChange={event => setUrlInput(event.target.value)}
          placeholder={`Enter ${uploadLabels.url}`}
          width="100%"
          onKeyDown={event => {
            if (event.key === 'Enter' && urlInput.trim()) {
              event.preventDefault();
              void handleApplyUrl();
            }
          }}
          iconProps={{
            end: [
              {
                icon: (
                  <Typography
                    variant="subtitle-medium"
                    color={urlInput.trim() ? carterColors['brand-600'] : carterColors['text-400']}
                  >
                    Add
                  </Typography>
                ),
                onAction: urlInput.trim() ? () => void handleApplyUrl() : undefined,
              },
            ],
          }}
        />
      )}

      {currentUrl && (
        <div className={styles.current_url}>
          <span className={styles.current_url_label}>
            <Typography variant="body-regular" color={carterColors['text-600']} fontSize="sm">
              {currentUrlLabel}
            </Typography>
          </span>
          <span className={styles.current_url_value}>
            <Typography variant="body-regular" color={carterColors['text-600']} fontSize="sm" trimLength={50}>
              {currentUrl}
            </Typography>
          </span>
        </div>
      )}
    </Field>
  );
};

export default OffsiteCreativeAssetField;
