import { useEffect, useState } from 'react';
import { useFormikContext } from 'formik';
import { EnumDisplayAssetType } from 'types';
import { showAlert, showLoader } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { placementNameFieldsForApi } from '@/modules/social-campaign-forms/helpers/placement-name-payload.util';
import { UnifiedDisplayChannelGroup } from '../helpers/unified-display-ad.helper';
import { findPlacementsMatchingImageRatio } from '../utils/placement-aspect-match.util';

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
  const { values, setValues, initialValues } = useFormikContext<UnifiedCreativeFormInput>();
  const [previewSelectionUrl, setPreviewSelectionUrl] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(() => {
    const fromValues = extractAssetUrlsFromPlacementAssets(values?.placementAssets);
    return fromValues.length > 0 ? fromValues : extractAssetUrlsFromPlacementAssets(initialValues?.placementAssets);
  });

  useEffect(() => {
    const existingUrls = extractAssetUrlsFromPlacementAssets(initialValues?.placementAssets);
    if (existingUrls.length > 0) {
      setUploadedUrls(existingUrls);
      if (!previewSelectionUrl) {
        setPreviewSelectionUrl(existingUrls[0]);
      }
    } else {
      setUploadedUrls([]);
      setPreviewSelectionUrl(null);
    }
  }, [initialValues?.placementAssets]);

  useEffect(() => {
    if (!values?.placementAssets?.length) {
      setUploadedUrls(prev => (prev.length > 0 ? [] : prev));
      setPreviewSelectionUrl(null);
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

    if (!previewSelectionUrl) {
      setPreviewSelectionUrl(newUrls[0]);
    }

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
            // Skip placements the user explicitly unchecked; auto-map all others by aspect ratio.
            if (idx >= 0 && placementAssets[idx].isPlacementChecked === false) continue;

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
      if (previewSelectionUrl && previewSelectionUrl.trim() === url) {
        setPreviewSelectionUrl(next[0] ?? null);
      }
      return next;
    });

    // Clear asset fields and reset isPlacementChecked to undefined so the row shows as unchecked
    // in the UI without being marked isPlacementChecked:false. Unlike false, undefined does not
    // trigger the explicit-uncheck skip in handleFileSelect, so a replacement upload can still
    // auto-remap these placements by aspect ratio.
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

  return {
    handleFileSelect,
    previewFileList,
    carouselImages: uploadedUrls,
    previewSelectionUrl,
    setPreviewSelectionUrl,
    removeUploadedAssetByUrl,
  };
}
