import React, { useMemo, useRef, useState } from 'react';
import { useFormikContext } from 'formik';
import { Button, CarterInput, CarterRadioGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { ClipboardPenLine } from 'lucide-react';
import { ImageIcon, AlertTriangleIcon as TriangleAlert } from '@/lib/icons';
import { Dialog } from '@/lib/material-ui';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import FileListPreview from '@/components/file-list-preview/file-list-preview.component';
import PreviewOverflowLabelList from '@/components/preview-overflow-label-list/preview-overflow-label-list.component';
import { UnifiedDisplayPlacementEntry } from '@/modules/social-campaign-forms/creative/helpers/unified-display-ad.helper';
import CreativeAssetSelectionDialog from '../../unified-creative-form/common/creative-asset-selection-dialog/creative-asset-selection-dialog.component';
import UnifiedCreativePreview from '../../unified-creative-form/common/unified-creative-preview/unified-creative-preview.component';
import {
  EditableAssetTranslation,
  OFFSITE_CREATIVE_FORM_NOTES,
  toAssetFormKey,
} from '../../../helper/offsite-creative-form.helper';
import { buildOffsiteDisplaySlots, OffsiteDisplaySlot } from '../../../helper/offsite-creative-display.helper';
import { useOffsiteDisplayUpload } from '../../../hooks/use-offsite-display-upload.hook';
import { UNIFIED_DISPLAY_BEST_PRACTICES } from '../../../helpers/unified-all-ad.helper';
import styles from './offsite-display-creative-upload.module.scss';

type UploadMode = 'file' | 'url';

type OffsiteDisplayCreativeUploadProps = {
  assets: EditableAssetTranslation[];
  canEditAll: boolean;
  isCreativeAccepted: boolean;
};

const toDialogPlacement = (slot: OffsiteDisplaySlot): UnifiedDisplayPlacementEntry => ({
  placementId: String(slot.index),
  placementName: slot.label,
  aspectRatios: slot.aspectRatios,
  dimensions: slot.dimensionsLabel,
});

const OffsiteDisplayCreativeUpload: React.FC<OffsiteDisplayCreativeUploadProps> = ({
  assets,
  canEditAll,
  isCreativeAccepted,
}) => {
  const { values, setFieldValue, errors, submitCount } = useFormikContext<Record<string, unknown>>();
  const filePickerRef = useRef<FilePickerDropzoneHandle>(null);
  const [uploadMode, setUploadMode] = useState<UploadMode>('file');
  const [urlInput, setUrlInput] = useState('');
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const [activeSlot, setActiveSlot] = useState<OffsiteDisplaySlot | null>(null);

  const slots = useMemo(() => buildOffsiteDisplaySlots(assets), [assets]);

  const getSlotUrl = (slot: OffsiteDisplaySlot): string => {
    const urlAsset = slot.urlAsset;
    if (!urlAsset) return '';

    const formKey = toAssetFormKey(urlAsset.index, urlAsset.key);
    const raw = values[formKey];
    return typeof raw === 'string' ? raw.trim() : '';
  };

  const canUpload = useMemo(() => {
    if (isCreativeAccepted || !canEditAll) return false;
    return slots.some(slot => Boolean(slot.urlAsset));
  }, [isCreativeAccepted, canEditAll, slots]);

  const {
    previewFileList,
    previewSelectionUrl,
    setPreviewSelectionUrl,
    handleFileSelect,
    handleAddUrl,
    assignUrlToSlot,
    removeUploadedAssetByUrl,
    uploadedUrls,
  } = useOffsiteDisplayUpload(slots, assets, values, setFieldValue);

  const allAvailableAssets = useMemo(() => {
    const seen = new Set(uploadedUrls);
    const merged = [...uploadedUrls];
    slots.forEach(slot => {
      const url = getSlotUrl(slot);
      if (url && !seen.has(url)) {
        seen.add(url);
        merged.push(url);
      }
    });
    return merged;
  }, [uploadedUrls, slots, values]);

  const openAssetDialogForSlot = (slot: OffsiteDisplaySlot) => {
    setActiveSlot(slot);
    setAssetDialogOpen(true);
  };

  const closeAssetDialog = () => {
    setAssetDialogOpen(false);
    setActiveSlot(null);
  };

  const isSlotEditable = (slot: OffsiteDisplaySlot): boolean => {
    if (isCreativeAccepted || !canEditAll) return false;
    return Boolean(slot.urlAsset);
  };

  const hasMissingImages = submitCount > 0 && slots.some(slot => slot.urlAsset && !getSlotUrl(slot));
  const slotErrorMessage = typeof errors._offsiteDisplaySlots === 'string' ? errors._offsiteDisplaySlots : undefined;

  const activeSlotUrl = activeSlot ? getSlotUrl(activeSlot) : '';
  const dialogPlacement = activeSlot ? toDialogPlacement(activeSlot) : null;

  return (
    <FormCardLayout
      headerProps={{
        icon: <ImageIcon />,
        title: OFFSITE_CREATIVE_FORM_NOTES.creativeUpload.cardTitle,
        subTitle: 'Upload all the relevant images as per the placements selected, in High Definition.',
      }}
    >
      <div className={styles.container}>
        {canUpload && (
          <div className={styles.input_container}>
            <div className={styles.input_picker_wrapper}>
              <div className={styles.upload_mode_toggle}>
                <CarterRadioGroup
                  options={[
                    { label: 'Image', value: 'file' },
                    { label: 'Image URL', value: 'url' },
                  ]}
                  value={uploadMode}
                  onValueChange={selected => setUploadMode(selected as UploadMode)}
                />
              </div>

              {uploadMode === 'file' ? (
                <>
                  <div className={styles.dropzone_grow}>
                    <FilePickerDropzone
                      ref={filePickerRef}
                      className={styles.dropzone_fill_height}
                      uploadOnSelect
                      handleFileSelect={handleFileSelect}
                      secondaryTitle="Supports .JPEG or .PNG formats"
                      acceptTypes="image/*"
                      multiple
                    />
                  </div>
                  <div className={styles.file_list_row}>
                    <FileListPreview
                      fileList={previewFileList}
                      onCancelClick={item => removeUploadedAssetByUrl(item.assetUrl)}
                      onItemClick={item => setPreviewSelectionUrl(item.assetUrl)}
                    />
                  </div>
                </>
              ) : (
                <>
                  <CarterInput
                    value={urlInput}
                    onChange={event => setUrlInput(event.target.value)}
                    placeholder="Enter Image URL"
                    width="100%"
                    onKeyDown={event => {
                      if (event.key === 'Enter' && urlInput.trim()) {
                        event.preventDefault();
                        handleAddUrl(urlInput);
                        setUrlInput('');
                      }
                    }}
                    iconProps={{
                      end: [
                        {
                          icon: (
                            <Button
                              variant="tertiary"
                              size="small"
                              label="Add"
                              disabled={!urlInput.trim()}
                              onClick={() => handleAddUrl(urlInput)}
                            />
                          ),
                          onAction: urlInput.trim() ? () => handleAddUrl(urlInput) : undefined,
                        },
                      ],
                    }}
                  />
                  <div className={styles.file_list_row}>
                    <FileListPreview
                      fileList={previewFileList}
                      onCancelClick={item => removeUploadedAssetByUrl(item.assetUrl)}
                      onItemClick={item => setPreviewSelectionUrl(item.assetUrl)}
                    />
                  </div>
                </>
              )}
            </div>

            <div className={styles.helper_notes}>
              <Typography variant="body-semibold" color="#000">
                Best Practices
              </Typography>
              <ul>
                {UNIFIED_DISPLAY_BEST_PRACTICES.map(item => (
                  <li key={item}>
                    <Typography variant="body-regular" color="#000">
                      {item}
                    </Typography>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className={styles.placement_container}>
          <div className={styles.slot_list}>
            {slots.map(slot => {
              const imageUrl = getSlotUrl(slot);
              const editable = isSlotEditable(slot);

              return (
                <div key={slot.index} className={styles.slot_item}>
                  <div className={styles.slot_row}>
                    <div className={styles.slot_thumb_wrapper}>
                      {imageUrl ? (
                        <button
                          type="button"
                          className={styles.slot_thumb_button}
                          onClick={() => setPreviewSelectionUrl(imageUrl)}
                          aria-label="Show creative in preview"
                        >
                          <img src={imageUrl} alt="" className={styles.slot_thumb} />
                        </button>
                      ) : (
                        <Typography variant="caption-regular" textAlign="center" color={carterColors['text-500']}>
                          No image
                        </Typography>
                      )}
                    </div>
                    <div className={styles.slot_meta}>
                      <Typography color={carterColors['text-900']} variant="body-medium">
                        {slot.label}
                      </Typography>
                      <div className={styles.slot_specs}>
                        {slot.aspectRatios.length > 0 && (
                          <PreviewOverflowLabelList items={slot.aspectRatios} previewMax={3} />
                        )}
                        {slot.aspectRatios.length > 0 && slot.dimensionsLabel ? (
                          <Typography variant="caption-regular" color={carterColors['text-400']}>
                            {'•'}
                          </Typography>
                        ) : null}
                        {slot.dimensionsLabel ? (
                          <Typography variant="caption-regular" color={carterColors['text-600']}>
                            {slot.dimensionsLabel}
                          </Typography>
                        ) : null}
                      </div>
                    </div>
                  </div>
                  <div className={styles.slot_actions}>
                    {editable && allAvailableAssets.length > 0 && (
                      <button
                        type="button"
                        className={styles.edit_btn}
                        onClick={() => openAssetDialogForSlot(slot)}
                        aria-label={`Update image for ${slot.label}`}
                      >
                        <ClipboardPenLine color={carterColors['grey-900']} size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className={styles.preview_wrapper}>
            <UnifiedCreativePreview url={previewSelectionUrl} type="image" />
          </div>
        </div>

        {(hasMissingImages || slotErrorMessage) && (
          <div className={styles.error_container}>
            <TriangleAlert size={16} color={carterColors['red-500']} />
            <Typography color={carterColors['red-500']}>
              {slotErrorMessage ?? 'Please add an image to at least one placement.'}
            </Typography>
          </div>
        )}
      </div>

      <Dialog open={assetDialogOpen} onClose={closeAssetDialog} fullWidth maxWidth="lg">
        <CreativeAssetSelectionDialog
          availableAssets={allAvailableAssets}
          placementWithChannel={
            dialogPlacement
              ? {
                  channelGroup: null,
                  placement: dialogPlacement,
                  linkedAssetUrl: activeSlotUrl,
                }
              : null
          }
          onClose={closeAssetDialog}
          onApply={selectedUrl => {
            if (!activeSlot) return;
            assignUrlToSlot(activeSlot, selectedUrl);
            closeAssetDialog();
          }}
          onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
        />
      </Dialog>
    </FormCardLayout>
  );
};

export default OffsiteDisplayCreativeUpload;
