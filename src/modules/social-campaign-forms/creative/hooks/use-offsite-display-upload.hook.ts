import { useEffect, useMemo, useState } from 'react';
import MediaService from '@/services/media/media.service';
import {
  applyCreativeSizeForAssetIndex,
  clearCreativeSizeForAssetIndex,
  EditableAssetTranslation,
  formatCreativeSizeFromDimensions,
  toAssetFormKey,
} from '../helper/offsite-creative-form.helper';
import {
  collectOffsiteDisplayImageUrls,
  OffsiteDisplaySlot,
} from '../helper/offsite-creative-display.helper';
import {
  placementAspectToNumber,
  ratiosMatch,
} from '../utils/placement-aspect-match.util';
import { parseDimensions } from '../../helpers/unified-placement-form-v2.helper';

const mediaService = new MediaService();

const syncCreativeSizeForSlot = async (
  assets: EditableAssetTranslation[],
  slot: OffsiteDisplaySlot,
  imageUrl: string,
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void,
) => {
  const trimmedUrl = imageUrl.trim();
  if (!trimmedUrl) {
    clearCreativeSizeForAssetIndex(assets, slot.index, setFieldValue);
    return;
  }

  try {
    const dims = await mediaService.getImageDimensionFromURL(trimmedUrl);
    if (!dims?.width || !dims?.height) return;
    applyCreativeSizeForAssetIndex(
      assets,
      slot.index,
      formatCreativeSizeFromDimensions(dims.width, dims.height),
      setFieldValue,
    );
  } catch {
    // Non-blocking: URL is still assigned even if dimensions cannot be read.
  }
};

const slotMatchesImageRatio = (
  slot: OffsiteDisplaySlot,
  imageWidth: number,
  imageHeight: number,
): boolean => {
  if (!imageWidth || !imageHeight) return false;
  const imageRatio = imageWidth / imageHeight;

  for (const label of slot.aspectRatios) {
    const target = placementAspectToNumber(label);
    if (target != null && ratiosMatch(imageRatio, target)) return true;
  }

  for (const { width, height } of parseDimensions(slot.dimensionsLabel || '')) {
    if (!width || !height) continue;
    if (ratiosMatch(imageRatio, width / height)) return true;
  }

  return false;
};

export function useOffsiteDisplayUpload(
  slots: OffsiteDisplaySlot[],
  assets: EditableAssetTranslation[],
  formValues: Record<string, unknown>,
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void,
) {
  const [previewSelectionUrl, setPreviewSelectionUrl] = useState<string | null>(null);
  const [uploadedUrls, setUploadedUrls] = useState<string[]>(() => collectOffsiteDisplayImageUrls(slots, formValues));

  const slotUrlsKey = useMemo(
    () => collectOffsiteDisplayImageUrls(slots, formValues).join('\u0000'),
    [slots, formValues],
  );

  useEffect(() => {
    const existingUrls = slotUrlsKey ? slotUrlsKey.split('\u0000').filter(Boolean) : [];
    if (existingUrls.length === 0) return;

    setUploadedUrls(prev => {
      const next = [...prev];
      let changed = false;
      existingUrls.forEach(url => {
        if (!next.includes(url)) {
          next.push(url);
          changed = true;
        }
      });
      return changed ? next : prev;
    });

    setPreviewSelectionUrl(prev => prev ?? existingUrls[0] ?? null);
  }, [slotUrlsKey]);

  const previewFileList = uploadedUrls.map(assetUrl => ({ assetUrl, type: 'image' as const }));

  const assignUrlToSlot = async (slot: OffsiteDisplaySlot, url: string) => {
    const trimmed = url.trim();
    if (!trimmed || !slot.urlAsset) return;

    const formKey = toAssetFormKey(slot.urlAsset.index, slot.urlAsset.key);
    setFieldValue(formKey, trimmed, true);
    await syncCreativeSizeForSlot(assets, slot, trimmed, setFieldValue);

    setUploadedUrls(prev => (prev.includes(trimmed) ? prev : [...prev, trimmed]));
    setPreviewSelectionUrl(trimmed);
  };

  const autoAssignUrlToMatchingSlots = async (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;

    let dims: { width: number; height: number } | null = null;
    try {
      dims = await mediaService.getImageDimensionFromURL(trimmed);
    } catch {
      dims = null;
    }

    const assignableSlots = slots.filter(slot => Boolean(slot.urlAsset));
    if (assignableSlots.length === 0) return;

    // Prefer aspect/dimension matches; if none match (or dims unknown), fill empty slots only.
    const matchingSlots =
      dims?.width && dims?.height
        ? assignableSlots.filter(slot => slotMatchesImageRatio(slot, dims.width, dims.height))
        : [];

    const targets =
      matchingSlots.length > 0
        ? matchingSlots
        : assignableSlots.filter(slot => {
            const formKey = toAssetFormKey(slot.urlAsset!.index, slot.urlAsset!.key);
            const current = formValues[formKey];
            return !(typeof current === 'string' && current.trim());
          });

    // Single-slot creatives: always replace so "replace media" works without a manual attach step.
    const slotsToUpdate =
      targets.length > 0 ? targets : assignableSlots.length === 1 ? assignableSlots : [];

    for (const slot of slotsToUpdate) {
      await assignUrlToSlot(slot, trimmed);
    }
  };

  const addUrlsToPool = (urls: string[]) => {
    const newUrls = urls.map(url => url.trim()).filter(Boolean).filter(url => !uploadedUrls.includes(url));
    if (!newUrls.length) return;

    setUploadedUrls(prev => [...prev, ...newUrls]);
    if (!previewSelectionUrl) {
      setPreviewSelectionUrl(newUrls[0]);
    }
  };

  const handleFileSelect = (urls: string[]) => {
    const incoming = urls.map(url => url.trim()).filter(Boolean);
    if (!incoming.length) return;
    addUrlsToPool(incoming);
    void Promise.all(incoming.map(url => autoAssignUrlToMatchingSlots(url)));
  };

  const handleAddUrl = (url: string) => {
    const trimmed = url.trim();
    if (!trimmed) return;
    addUrlsToPool([trimmed]);
    void autoAssignUrlToMatchingSlots(trimmed);
  };

  const removeUploadedAssetByUrl = (assetUrl: string) => {
    const url = assetUrl.trim();
    if (!url) return;

    setUploadedUrls(prev => {
      const next = prev.filter(item => item.trim() !== url);
      if (previewSelectionUrl?.trim() === url) {
        setPreviewSelectionUrl(next[0] ?? null);
      }
      return next;
    });

    slots.forEach(slot => {
      const urlAsset = slot.urlAsset;
      if (!urlAsset) return;

      const formKey = toAssetFormKey(urlAsset.index, urlAsset.key);
      const current = formValues[formKey];
      if (typeof current === 'string' && current.trim() === url) {
        setFieldValue(formKey, '', true);
        clearCreativeSizeForAssetIndex(assets, slot.index, setFieldValue);
      }
    });
  };

  return {
    previewFileList,
    previewSelectionUrl,
    setPreviewSelectionUrl,
    handleFileSelect,
    handleAddUrl,
    assignUrlToSlot,
    removeUploadedAssetByUrl,
    uploadedUrls,
  };
}
