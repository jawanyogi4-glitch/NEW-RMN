import { useEffect, useState } from 'react';
import { useFormikContext } from 'formik';
import { showAlert, showLoader } from '@/redux/actions';
import MediaService from '@/services/media/media.service';
import {
  type UnifiedCreativeFormInput,
  type UnifiedPlacementAssetFormRow,
} from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { UnifiedDisplayChannelGroup } from '../helpers/unified-display-ad.helper';
import { placementAspectToNumber, ratiosMatch } from '../utils/placement-aspect-match.util';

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
  const { values, setFieldValue, initialValues } = useFormikContext<UnifiedCreativeFormInput>();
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
    }
  }, [initialValues?.placementAssets]);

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

    let placementAssets: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
      ? [...values.placementAssets]
      : [];

    const placements = channelGroups.flatMap(g => g.placements);
    const placementIdsTouched = new Set<string>();
    showLoader(true);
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

      const imageRatio = dims.width / dims.height;

      for (const p of placements) {
        const placementId = String(p.placementId);
        let labels: string[] = [];
        if (Array.isArray(p.aspectRatios) && p.aspectRatios.length > 0) {
          labels = p.aspectRatios;
        } else if (p.aspectRatio) {
          labels = [p.aspectRatio];
        }

        let matchedLabel: string | undefined;
        for (const label of labels) {
          const target = placementAspectToNumber(label);
          if (target != null && ratiosMatch(imageRatio, target)) {
            matchedLabel = label;
            break;
          }
        }
        if (matchedLabel == null) continue;

        const idx = placementAssets.findIndex(a => String(a.placementId) === placementId);
        if (idx >= 0 && placementAssets[idx].isPlacementChecked === false) continue;

        const row: UnifiedPlacementAssetFormRow = {
          ...(idx >= 0 ? placementAssets[idx] : {}),
          placementId,
          assetUrl: url,
          aspectRatio: matchedLabel,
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

    setFieldValue('placementAssets', placementAssets);
    if (placementIdsTouched.size > 0) {
      const prevEnabled = new Set((values.displayEnabledPlacementIds ?? []).map(String));
      placementIdsTouched.forEach(id => prevEnabled.add(id));
      setFieldValue('displayEnabledPlacementIds', Array.from(prevEnabled));
    }
    showLoader(false);
  };

  const removeUploadedAssetByUrl = (assetUrl: string) => {
    const url = typeof assetUrl === 'string' ? assetUrl.trim() : '';
    if (!url) return;

    setUploadedUrls(prev => prev.filter(u => (typeof u === 'string' ? u.trim() : '') !== url));

    const current = Array.isArray(values?.placementAssets) ? [...values.placementAssets] : [];
    setFieldValue(
      'placementAssets',
      current.filter(a => (typeof a.assetUrl === 'string' ? a.assetUrl.trim() : '') !== url),
    );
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
