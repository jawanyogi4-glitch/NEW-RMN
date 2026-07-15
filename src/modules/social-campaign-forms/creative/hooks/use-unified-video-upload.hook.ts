import { useCallback, useEffect, useState } from 'react';
import { useFormikContext } from 'formik';
import logger from '@/common/logger';
import { showAlert } from '@/redux/actions';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import MediaService from '@/services/media/media.service';
import { mergePlacementAssetsForVideoDimensions } from '@/modules/social-campaign-forms/creative/utils/video-placement-aspect-sync.util';
import { UnifiedDisplayChannelGroup } from '../helpers/unified-display-ad.helper';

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

export function useUnifiedVideoUpload(channelGroups: UnifiedDisplayChannelGroup[]) {
  const { values, setFieldValue, setValues, initialValues } = useFormikContext<UnifiedCreativeFormInput>();
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(() => {
    const fromValues = extractAssetUrlsFromPlacementAssets(values?.placementAssets);
    return fromValues.length > 0 ? fromValues : extractAssetUrlsFromPlacementAssets(initialValues?.placementAssets);
  });

  useEffect(() => {
    const existingUrls = extractAssetUrlsFromPlacementAssets(initialValues?.placementAssets);
    if (existingUrls.length > 0) {
      setUploadedUrls(existingUrls);
    }
  }, [initialValues?.placementAssets]);

  const previewFileList: Array<{ assetUrl: string; type: 'image' | 'video' }> = uploadedUrls.map(assetUrl => ({
    assetUrl,
    type: 'video',
  }));

  const handleFileSelect = async (urls: string[]) => {
    const newUrls = urls.map(u => (typeof u === 'string' ? u.trim() : '')).filter(Boolean);
    if (!newUrls.length) return;

    const known = new Set(uploadedUrls);
    const incoming = Array.from(new Set(newUrls));
    const urlsToProcess = incoming.filter(url => !known.has(url));
    const mergedUrls = Array.from(new Set([...uploadedUrls, ...incoming]));
    setUploadedUrls(mergedUrls);

    const allowed = new Set(mergedUrls);
    let placementAssets: UnifiedPlacementAssetFormRow[] = (
      Array.isArray(values?.placementAssets) ? values.placementAssets : []
    ).filter(a => {
      const u = typeof a?.assetUrl === 'string' ? a.assetUrl.trim() : '';
      return !u || allowed.has(u);
    });
    const placementIdsTouched = new Set<string>();

    for (const url of urlsToProcess) {
      try {
        const meta = await new MediaService().getVideoMetadataFromUrl(url);
        if (!meta?.width || !meta?.height) {
          showAlert({ title: 'Could not read video dimensions.', variant: 'warning' });
          continue;
        }

        const { placementAssets: next, touchedPlacementIds } = mergePlacementAssetsForVideoDimensions(
          placementAssets,
          channelGroups,
          url,
          meta.width,
          meta.height,
        );
        placementAssets = next;
        touchedPlacementIds.forEach(id => placementIdsTouched.add(id));
      } catch (error) {
        logger.error('Failed to process uploaded video for placement matching', error);
        showAlert({
          title: 'Failed to read one of your videos. Other files were still processed.',
          variant: 'warning',
        });
      }
    }

    setValues(currentValues => {
      const updated: UnifiedCreativeFormInput = { ...currentValues, placementAssets };
      if (placementIdsTouched.size > 0) {
        const prevEnabled = new Set((currentValues.displayEnabledPlacementIds ?? []).map(String));
        placementIdsTouched.forEach(id => prevEnabled.add(id));
        updated.displayEnabledPlacementIds = Array.from(prevEnabled);
      }
      return updated;
    }, true);
  };

  const removeUploadedAssetByUrl = (assetUrl: string) => {
    const url = typeof assetUrl === 'string' ? assetUrl.trim() : '';
    if (!url) return;

    setUploadedUrls(prev => {
      const next = prev.filter(u => (typeof u === 'string' ? u.trim() : '') !== url);
      if (next.length === 0) {
        setFieldValue('videoCard.aspectRatio', '');
        setFieldValue('videoCard.duration', '');
      }
      return next;
    });

    setValues(currentValues => {
      const placementAssets = Array.isArray(currentValues.placementAssets)
        ? currentValues.placementAssets.map(row => {
            const rowUrl = typeof row.assetUrl === 'string' ? row.assetUrl.trim() : '';
            if (rowUrl !== url) return row;
            const keepSelected = row.isPlacementChecked !== false;
            return {
              ...row,
              assetUrl: undefined,
              mainImageWidth: undefined,
              mainImageHeight: undefined,
              creativeSize: undefined,
              ...(keepSelected ? { isPlacementChecked: true as const } : { isPlacementChecked: false as const }),
            };
          })
        : [];
      return { ...currentValues, placementAssets };
    });
  };

  const clearUploadedVideos = useCallback(() => {
    setUploadedUrls([]);
  }, []);

  return { handleFileSelect, previewFileList, removeUploadedAssetByUrl, clearUploadedVideos };
}
