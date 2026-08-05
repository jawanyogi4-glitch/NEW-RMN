import React, { useEffect, useRef, useState } from 'react';
import { useFormikContext } from 'formik';
import { CarterDrawer } from 'shyftlabs-dsl';
import { EnumDisplayAssetType } from 'types';
import { showAlert, showLoader } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import FilePickerDropzone, {
  type FilePickerDropzoneHandle,
} from '@/components/file-picker-drop-zone/file-picker-drop-zone.component';
import FileListPreview from '@/components/file-list-preview/file-list-preview.component';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';
import {
  type UnifiedDisplayChannelGroup,
  type UnifiedDisplayPlacementEntry,
  type UnifiedPlacementWithChannelGroup,
} from '../helpers/unified-display-ad.helper';
import { UNIFIED_DISPLAY_BEST_PRACTICES } from '../helpers/unified-all-ad.helper';
import { findPlacementsMatchingImageRatio } from '../utils/placement-aspect-match.util';
import BestPracticesAccordion from '../components/unified-creative-form/common/best-practices-accordion/best-practices-accordion.component';
import CreativeAssetSelectionDialog from '../components/unified-creative-form/common/creative-asset-selection-dialog/creative-asset-selection-dialog.component';
import styles from '../components/unified-creative-form/unified-display-form/unified-display-form.module.scss';

const mediaService = new MediaService();

function extractAssetUrlsFromPlacementAssets(assets: UnifiedCreativeFormInput['placementAssets']): string[] {
  if (!Array.isArray(assets)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const row of assets) {
    const u = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
    if (!u || seen.has(u)) continue;
    seen.add(u);
    out.push(u);
  }
  return out;
}

export function useUnifiedDisplayUpload(channelGroups: UnifiedDisplayChannelGroup[]) {
  const { values, setValues, setFieldValue } = useFormikContext<UnifiedCreativeFormInput>();
  const [previewSelectionUrl, setPreviewSelectionUrl] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(() =>
    extractAssetUrlsFromPlacementAssets(values?.placementAssets),
  );
  const filePickerRef = useRef<FilePickerDropzoneHandle>(null);
  const [assetDialogOpen, setAssetDialogOpen] = useState(false);
  const assetDialogContextRef = useRef<UnifiedPlacementWithChannelGroup>(null);

  useEffect(() => {
    if (!values?.placementAssets?.length) {
      setUploadedUrls(prev => (prev.length > 0 ? [] : prev));
      setPreviewSelectionUrl(null);
      return;
    }
    const existingUrls = extractAssetUrlsFromPlacementAssets(values.placementAssets);
    if (existingUrls.length > 0) {
      setUploadedUrls(existingUrls);
      setPreviewSelectionUrl(prev => prev ?? existingUrls[0]);
    }
  }, [values?.placementAssets]);

  const previewFileList: Array<{ assetUrl: string; type: 'image' | 'video' }> = uploadedUrls.map(assetUrl => ({
    assetUrl,
    type: 'image',
  }));

  const handleFileSelect = async (urls: string[]) => {
    if (!urls.length) return;
    const newUrls = urls.filter(u => !uploadedUrls.includes(u));
    if (!newUrls.length) return;
    setUploadedUrls(prev => [...prev, ...newUrls]);
    if (!previewSelectionUrl) setPreviewSelectionUrl(newUrls[0]);

    const uploads: Array<{ url: string; dims: { width: number; height: number } }> = [];
    showLoader(true);
    try {
      for (const url of newUrls) {
        let dims: { width: number; height: number } | null = null;
        try {
          dims = await mediaService.getImageDimensionFromURL(url);
        } catch {
          dims = null;
        }
        if (!dims?.width || !dims?.height) {
          showAlert({ title: 'Could not read image dimensions.', variant: 'warning' });
          continue;
        }
        uploads.push({ url, dims });
      }
      if (uploads.length === 0) return;

      setValues(currentValues => {
        let placementAssets: UnifiedPlacementAssetFormRow[] = Array.isArray(currentValues.placementAssets)
          ? [...currentValues.placementAssets]
          : [];
        const placementIdsTouched = new Set<string>();
        for (const { url, dims } of uploads) {
          const matches = findPlacementsMatchingImageRatio(channelGroups, dims.width, dims.height);
          for (const { placement: p, matchedAspectLabel } of matches) {
            const placementId = String(p.placementId);
            const idx = placementAssets.findIndex(a => String(a.placementId) === placementId);
            if (idx >= 0 && placementAssets[idx].isPlacementChecked === false) continue;
            if (idx >= 0 && placementAssets[idx].assetUrl?.trim()) continue;
            const row: UnifiedPlacementAssetFormRow = {
              ...(idx >= 0 ? placementAssets[idx] : {}),
              placementId,
              ...placementNameFieldsForApi(p),
              assetUrl: url,
              assetType: EnumDisplayAssetType.NormalAsset,
              aspectRatio: matchedAspectLabel,
              isPlacementChecked: true,
              mainImageWidth: dims.width,
              mainImageHeight: dims.height,
              creativeSize: `${dims.width}x${dims.height}`,
            };
            if (idx >= 0) placementAssets[idx] = row;
            else placementAssets.push(row);
            placementIdsTouched.add(placementId);
          }
        }
        const updated: UnifiedCreativeFormInput = { ...currentValues, placementAssets };
        if (placementIdsTouched.size > 0) {
          const prevEnabled = new Set((currentValues.displayEnabledPlacementIds ?? []).map(String));
          placementIdsTouched.forEach(id => prevEnabled.add(id));
          updated.displayEnabledPlacementIds = Array.from(prevEnabled);
        }
        return updated;
      });
    } finally {
      showLoader(false);
    }
  };

  const removeUploadedAssetByUrl = (assetUrl: string) => {
    const url = typeof assetUrl === 'string' ? assetUrl.trim() : '';
    if (!url) return;
    setUploadedUrls(prev => {
      const next = prev.filter(u => (typeof u === 'string' ? u.trim() : '') !== url);
      if (previewSelectionUrl && previewSelectionUrl.trim() === url) setPreviewSelectionUrl(next[0] ?? null);
      return next;
    });
    setValues(currentValues => {
      const placementAssets = Array.isArray(currentValues.placementAssets)
        ? currentValues.placementAssets.map(row => {
            const rowUrl = typeof row.assetUrl === 'string' ? row.assetUrl.trim() : '';
            if (rowUrl !== url) return row;
            return {
              ...row,
              assetUrl: undefined,
              isPlacementChecked: undefined,
              mainImageWidth: undefined,
              mainImageHeight: undefined,
              creativeSize: undefined,
            };
          })
        : [];
      return { ...currentValues, placementAssets };
    });
  };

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
      current[idx] = {
        ...current[idx],
        placementId,
        assetUrl: url,
        assetType: EnumDisplayAssetType.NormalAsset,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
      };
    } else {
      const aspectRatio = placement.aspectRatios?.[0] ?? placement.aspectRatio;
      current.push({
        placementId,
        assetUrl: url,
        assetType: EnumDisplayAssetType.NormalAsset,
        isPlacementChecked: true,
        ...placementNameFieldsForApi(placement),
        ...(aspectRatio ? { aspectRatio } : {}),
      });
    }
    setFieldValue('placementAssets', current);
    closeAssetDialog();
  };

  const renderSection = () => (
    <div className={styles.input_container}>
      <div className={styles.input_picker_wrapper}>
        <FilePickerDropzone
          ref={filePickerRef}
          className={styles.dropzone_fill_height}
          uploadOnSelect
          handleFileSelect={handleFileSelect}
          secondaryTitle="Supports .JPEG or .PNG formats"
          acceptTypes="image/*"
          multiple
        />
        <div className={styles.file_list_row}>
          <FileListPreview
            fileList={previewFileList}
            onCancelClick={item => removeUploadedAssetByUrl(item.assetUrl)}
            onItemClick={item => setPreviewSelectionUrl(item.assetUrl)}
          />
        </div>
      </div>
      <BestPracticesAccordion items={UNIFIED_DISPLAY_BEST_PRACTICES} />
    </div>
  );

  const renderDialog = () => (
    <CarterDrawer anchor="right" open={assetDialogOpen} onClose={closeAssetDialog}>
      <CreativeAssetSelectionDialog
        availableAssets={previewFileList.map(f => f.assetUrl)}
        placementWithChannel={assetDialogContextRef.current}
        adType={values.adType ?? undefined}
        onClose={closeAssetDialog}
        onApply={onApplyAssetSelection}
        onImportNewAsset={() => filePickerRef.current?.openFilePicker()}
      />
    </CarterDrawer>
  );

  return {
    handleFileSelect,
    previewFileList,
    carouselImages: uploadedUrls,
    previewSelectionUrl,
    setPreviewSelectionUrl,
    removeUploadedAssetByUrl,
    openAssetDialogForPlacement,
    renderSection,
    renderDialog,
  };
}
