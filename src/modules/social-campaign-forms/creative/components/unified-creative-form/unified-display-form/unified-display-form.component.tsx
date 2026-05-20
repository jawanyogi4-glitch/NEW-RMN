import { carterColors, Typography } from 'shyftlabs-dsl';
import { useFormikContext } from 'formik';
import { useRef, useState } from 'react';
import { useUnifiedPlacementSelectionActions } from '@/modules/social-campaign-forms/creative/hooks/use-unified-placement-selection-actions.hook';
import { ImageIcon } from '@/lib/icons';
import FormCardLayout from '@/components/form-card-layout/form-card-layout.component';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import FileListPreview from '@/components/file-list-preview/file-list-preview.component';
import { useUnifiedDisplayUpload } from '@/modules/social-campaign-forms/creative/hooks/use-unified-display-upload.hook';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { AlertTriangleIcon as TriangleAlert } from '@/lib/icons';
import { Dialog } from '@/lib/material-ui';
import {
  UNIFIED_DISPLAY_BEST_PRACTICES,
  UnifiedDisplayChannelGroup,
  UnifiedDisplayPlacementEntry,
  UnifiedPlacementWithChannelGroup,
} from '../../../helpers/unified-display-ad.helper';
import UnifiedCreativePlacementSelection from '../common/unified-creative-placement-selection/unified-creative-placement-selection.component';
import CreativeAssetSelectionDialog from '../common/creative-asset-selection-dialog/creative-asset-selection-dialog.component';
import UnifiedCreativePreview from '../common/unified-creative-preview/unified-creative-preview.component';
import styles from './unified-display-form.module.scss';

type UnifiedDisplayFormProps = {
  channelGroups: UnifiedDisplayChannelGroup[];
};

const UnifiedDisplayForm = ({ channelGroups }: UnifiedDisplayFormProps) => {
  const { errors, values, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const { onChannelToggle, onPlacementCheck } = useUnifiedPlacementSelectionActions(channelGroups);

  const { handleFileSelect, previewSelectionUrl, setPreviewSelectionUrl, previewFileList, removeUploadedAssetByUrl } =
    useUnifiedDisplayUpload(channelGroups);

  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const filePickerRef = useRef<FilePickerDropzoneHandle>(null);
  const assetDialogContextRef = useRef<UnifiedPlacementWithChannelGroup>(null);

  const openAssetDialogForPlacement = (placement: UnifiedDisplayPlacementEntry) => {
    const group =
      channelGroups.find(g => g.placements.some(p => String(p.placementId) === String(placement.placementId))) ?? null;
    const placementId = String(placement.placementId);
    let linkedAssetUrl: string | undefined;
    if (Array.isArray(values.placementAssets)) {
      const row = values.placementAssets.find(a => String(a.placementId) === placementId);
      const u = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
      if (u) linkedAssetUrl = u;
    }
    assetDialogContextRef.current = { channelGroup: group, placement, linkedAssetUrl };
    setAssetDialogOpen(true);
  };

  const closeAssetDialog = () => {
    setAssetDialogOpen(false);
    assetDialogContextRef.current = null;
  };

  const onNotesClick = (placement: UnifiedDisplayPlacementEntry) => {
    openAssetDialogForPlacement(placement);
  };

  const onApplyAssetSelection = (selectedUrl: string) => {
    const url = selectedUrl.trim();
    if (!url) return;

    const placement = assetDialogContextRef.current?.placement;
    if (!placement) return;

    const current: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];

    const placementId = String(placement.placementId);
    const idx = current.findIndex(a => String(a.placementId) === placementId);

    if (idx >= 0) {
      current[idx] = { ...current[idx], placementId, assetUrl: url, isPlacementChecked: true };
    } else {
      const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
      current.push({
        placementId,
        assetUrl: url,
        isPlacementChecked: true,
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }

    setFieldValue('placementAssets', current);
    closeAssetDialog();
  };

  const availableAssetUrls = previewFileList.map(f => f.assetUrl);

  return (
    <FormCardLayout
      headerProps={{
        icon: <ImageIcon />,
        title: 'Creative Upload',
        subTitle: 'Upload all the relevant images as per the placements selected, in High Definition',
      }}
    >
      <div className={styles.container}>
        <div className={styles.input_container}>
          <div className={styles.input_picker_wrapper}>
            <div className={styles.dropzone_grow}>
              <FilePickerDropzone
                ref={filePickerRef}
                className={styles.dropzone_fill_height}
                uploadOnSelect
                handleFileSelect={handleFileSelect}
                secondaryTitle="Supports .JPEG or .PNG formats"
                acceptTypes={'image/*'}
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
        <div className={styles.placement_container}>
          <div className={styles.placement_section}>
            <UnifiedCreativePlacementSelection
              channelGroups={channelGroups}
              placementAssets={values.placementAssets ?? []}
              notesActionEnabled={previewFileList.length > 0}
              onChannelToggle={onChannelToggle}
              onPlacementCheck={onPlacementCheck}
              onNotesClick={onNotesClick}
              onPlacementAssetImageClick={setPreviewSelectionUrl}
            />
          </div>
          <div className={styles.preview_wrapper}>
            <UnifiedCreativePreview url={previewSelectionUrl} type="image" />
          </div>
        </div>

        {!!errors.placementAssets && (
          <div className={styles.error_container}>
            <TriangleAlert size={16} color={carterColors['red-500']} />
            <Typography color={carterColors['red-500']}>{errors.placementAssets}</Typography>
          </div>
        )}
      </div>

      <Dialog open={assetDialogOpen} onClose={closeAssetDialog} fullWidth maxWidth="lg">
        <CreativeAssetSelectionDialog
          availableAssets={availableAssetUrls}
          placementWithChannel={assetDialogContextRef.current}
          onClose={closeAssetDialog}
          onApply={onApplyAssetSelection}
          onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
        />
      </Dialog>
    </FormCardLayout>
  );
};

export default UnifiedDisplayForm;
