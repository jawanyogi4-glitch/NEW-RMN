import {
  EditableAssetTranslation,
  groupOffsiteCreativeAssets,
  isAssetMediaUrlField,
  isImageCompanionAssetKey,
  toAssetFormKey,
} from './offsite-creative-form.helper';

const SLOT_LABEL_KEYS = ['placementName', 'placement_name', 'name', 'label', 'channelName', 'channel'];
const ASPECT_RATIO_KEYS = ['aspectRatio', 'aspect_ratio'];
const DIMENSION_KEYS = ['dimensions', 'minSize', 'creativeSize', 'size'];

/** Preferred primary image keys for display placement slots (Yahoo uses `imageUrl`). */
const DISPLAY_SLOT_MEDIA_URL_KEYS = ['url', 'assetUrl', 'imageUrl', 'mediaUrl'] as const;

const SLOT_DISPLAY_ONLY_KEYS = new Set([
  ...SLOT_LABEL_KEYS,
  ...ASPECT_RATIO_KEYS,
  ...DIMENSION_KEYS,
  'minWidth',
  'minHeight',
  'width',
  'height',
]);

export const isOffsiteDisplaySlotMediaUrlAsset = (asset: EditableAssetTranslation): boolean => {
  if (DISPLAY_SLOT_MEDIA_URL_KEYS.includes(asset.key as (typeof DISPLAY_SLOT_MEDIA_URL_KEYS)[number])) {
    return true;
  }
  // Fall back for DSP-specific media URL keys while excluding companion/landing URLs.
  return isAssetMediaUrlField(asset) && !isImageCompanionAssetKey(asset.key);
};

export type OffsiteDisplaySlot = {
  index: number;
  urlAsset?: EditableAssetTranslation;
  label: string;
  aspectRatios: string[];
  dimensionsLabel: string;
  assets: EditableAssetTranslation[];
};

const readStringValue = (value: unknown): string | undefined => {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed || undefined;
};

const readAssetString = (assets: EditableAssetTranslation[], keys: string[]): string | undefined => {
  for (const key of keys) {
    const asset = assets.find(item => item.key === key);
    const value = readStringValue(asset?.value);
    if (value) return value;
  }
  return undefined;
};

const readAspectRatios = (assets: EditableAssetTranslation[]): string[] => {
  const ratios: string[] = [];
  ASPECT_RATIO_KEYS.forEach(key => {
    const asset = assets.find(item => item.key === key);
    const value = readStringValue(asset?.value);
    if (value) ratios.push(value);
  });
  return ratios;
};

const readDimensionsLabel = (assets: EditableAssetTranslation[]): string => {
  const direct = readAssetString(assets, DIMENSION_KEYS);
  if (direct) return direct;

  const minWidth = readAssetString(assets, ['minWidth', 'width']);
  const minHeight = readAssetString(assets, ['minHeight', 'height']);
  if (minWidth && minHeight) {
    return `Min size ${minWidth}x${minHeight}`;
  }

  return '';
};

export const isOffsiteSlotDisplayMetadataKey = (key: string): boolean => SLOT_DISPLAY_ONLY_KEYS.has(key);

export const buildOffsiteDisplaySlots = (assets: EditableAssetTranslation[]): OffsiteDisplaySlot[] => {
  const grouped = groupOffsiteCreativeAssets(assets);

  return Array.from(grouped.entries())
    .sort(([left], [right]) => left - right)
    .map(([index, slotAssets]) => ({
      index,
      urlAsset:
        slotAssets.find(asset =>
          DISPLAY_SLOT_MEDIA_URL_KEYS.includes(asset.key as (typeof DISPLAY_SLOT_MEDIA_URL_KEYS)[number]),
        ) ?? slotAssets.find(isOffsiteDisplaySlotMediaUrlAsset),
      label: readAssetString(slotAssets, SLOT_LABEL_KEYS) ?? `Placement ${index + 1}`,
      aspectRatios: readAspectRatios(slotAssets),
      dimensionsLabel: readDimensionsLabel(slotAssets),
      assets: slotAssets,
    }));
};

export const collectOffsiteDisplayImageUrls = (
  slots: OffsiteDisplaySlot[],
  formValues: Record<string, unknown>,
): string[] => {
  const seen = new Set<string>();
  const urls: string[] = [];

  slots.forEach(slot => {
    const urlAsset = slot.urlAsset;
    if (!urlAsset) return;

    const formKey = toAssetFormKey(urlAsset.index, urlAsset.key);
    const raw = formValues[formKey];
    const url = typeof raw === 'string' ? raw.trim() : '';
    if (!url || seen.has(url)) return;

    seen.add(url);
    urls.push(url);
  });

  return urls;
};

export const partitionOffsiteDisplayFormAssets = (assets: EditableAssetTranslation[]) => {
  const slotAssets: EditableAssetTranslation[] = [];
  const metadataAssets: EditableAssetTranslation[] = [];

  assets.forEach(asset => {
    if (isOffsiteDisplaySlotMediaUrlAsset(asset) || isOffsiteSlotDisplayMetadataKey(asset.key)) {
      slotAssets.push(asset);
      return;
    }
    metadataAssets.push(asset);
  });

  return { slotAssets, metadataAssets };
};
