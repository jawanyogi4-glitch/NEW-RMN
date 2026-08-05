import isEqual from 'lodash/isEqual';
import { VideoSourceType } from 'types';
import { EditableTypedTranslation } from 'types';
import { UnifiedCreativeFormInput, UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { isUnifiedAudioAdType, isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import { EditableAssetTranslation, toAssetFormKey } from './offsite-creative-form.helper';

const MEDIA_ASSET_KEYS = new Set([
  'url',
  'assetUrl',
  'imageUrl',
  'mediaUrl',
  'thumbnailUrl',
  'closedCaptionsUrl',
  'captionsUrl',
  'companionUrl',
  'vastTagUrl',
  'videoUrl',
  'audioUrl',
]);

const OFFSITE_MEDIA_FORMAT_KEYS = ['type', 'format', 'adType'] as const;

const normalizeOffsiteCreativeAdType = (value: unknown): string | undefined => {
  if (value == null) return undefined;
  const raw = String(value).trim();
  if (!raw) return undefined;

  const upper = raw.toUpperCase();
  if (upper.includes('CTV')) return 'CTV';
  if (upper.includes('VIDEO')) return 'VIDEO';
  if (upper.includes('AUDIO')) return 'AUDIO';
  if (upper.includes('DISPLAY')) return 'DISPLAY';
  if (upper.includes('NATIVE')) return 'NATIVE';

  return upper;
};

export const isOffsiteCreativeMediaFormat = (adType?: string | null): boolean => {
  if (!adType) return false;
  return (
    isUnifiedVideoLikeAdType(adType) ||
    isUnifiedAudioAdType(adType) ||
    adType === 'DISPLAY' ||
    adType === 'NATIVE' ||
    adType === 'IMAGE'
  );
};

const resolveMediaFormatFromRecord = (record: Record<string, unknown>): string | undefined => {
  for (const key of OFFSITE_MEDIA_FORMAT_KEYS) {
    const normalized = normalizeOffsiteCreativeAdType(record[key]);
    if (normalized && isOffsiteCreativeMediaFormat(normalized)) {
      return normalized;
    }
  }
  return undefined;
};

export const getCreativeAdTypeFromEntityData = (
  data: unknown,
  translations: EditableTypedTranslation[],
): string | undefined => {
  if (data && typeof data === 'object') {
    const fromData = resolveMediaFormatFromRecord(data as Record<string, unknown>);
    if (fromData) return fromData;
  }

  for (const key of OFFSITE_MEDIA_FORMAT_KEYS) {
    const field = translations.find(item => item.key === key);
    const normalized = normalizeOffsiteCreativeAdType(field?.value);
    if (normalized && isOffsiteCreativeMediaFormat(normalized)) return normalized;
  }

  return undefined;
};

export const resolveOffsiteCreativeAdType = (
  formValues: Record<string, unknown>,
  entityData: unknown,
  translations: EditableTypedTranslation[],
): string | undefined => {
  const fromForm = resolveMediaFormatFromRecord(formValues as Record<string, unknown>);
  if (fromForm) return fromForm;
  return getCreativeAdTypeFromEntityData(entityData, translations);
};

export const getAdItemIdFromEntityData = (
  data: unknown,
  translations: EditableTypedTranslation[],
): string | undefined => {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    if (record.adItemId != null && `${record.adItemId}`.trim()) return `${record.adItemId}`.trim();
  }

  const adItemField = translations.find(field => field.key === 'adItemId');
  if (adItemField?.value != null && `${adItemField.value}`.trim()) {
    return `${adItemField.value}`.trim();
  }

  return undefined;
};

export const isOffsiteMediaAssetField = (asset: EditableAssetTranslation): boolean =>
  MEDIA_ASSET_KEYS.has(asset.key) || asset.valueType?.toUpperCase() === 'URL';

export const partitionOffsiteCreativeAssets = (assets: EditableAssetTranslation[]) => {
  const mediaAssets: EditableAssetTranslation[] = [];
  const metadataAssets: EditableAssetTranslation[] = [];

  assets.forEach(asset => {
    if (isOffsiteMediaAssetField(asset)) {
      mediaAssets.push(asset);
    } else {
      metadataAssets.push(asset);
    }
  });

  return { mediaAssets, metadataAssets };
};

const getAssetValue = (assets: EditableAssetTranslation[], key: string): unknown => {
  const asset = assets.find(item => item.key === key);
  return asset?.value;
};

const parsePlacementAssetsFromEntityData = (data: unknown): UnifiedPlacementAssetFormRow[] => {
  if (!data || typeof data !== 'object') return [];

  const placementAssets = (data as { placementAssets?: unknown }).placementAssets;
  if (!Array.isArray(placementAssets)) return [];

  return placementAssets
    .filter((row): row is Record<string, unknown> => Boolean(row) && typeof row === 'object')
    .map(row => ({
      placementId: `${row.placementId ?? row.placement_id ?? ''}`,
      assetUrl: typeof row.assetUrl === 'string' ? row.assetUrl : typeof row.asset_url === 'string' ? row.asset_url : '',
      aspectRatio: typeof row.aspectRatio === 'string' ? row.aspectRatio : undefined,
      isPlacementChecked: Boolean(row.assetUrl || row.asset_url),
    }))
    .filter(row => row.placementId);
};

const normalizeAssetUrlValue = (value: unknown): string | string[] => {
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === 'string' && item.trim().length > 0);
  }
  if (typeof value === 'string' && value.trim()) return value.trim();
  return '';
};

export const buildOffsiteUnifiedBridgeValues = (
  entityData: unknown,
  assets: EditableAssetTranslation[],
  translations: EditableTypedTranslation[],
  adType?: string,
): UnifiedCreativeFormInput => {
  const resolvedAdType = adType ?? getCreativeAdTypeFromEntityData(entityData, translations) ?? 'DISPLAY';
  const assetUrl = normalizeAssetUrlValue(getAssetValue(assets, 'url') ?? getAssetValue(assets, 'assetUrl'));
  const placementAssets = parsePlacementAssetsFromEntityData(entityData);

  const translationMap = translations.reduce<Record<string, unknown>>((acc, field) => {
    acc[field.key] = field.value;
    return acc;
  }, {});

  const videoSourceRaw = getAssetValue(assets, 'videoSourceType') ?? translationMap.videoSourceType;
  const videoSourceType =
    videoSourceRaw === VideoSourceType.VastTag || videoSourceRaw === 'VAST_TAG'
      ? VideoSourceType.VastTag
      : VideoSourceType.Video;

  return {
    adType: resolvedAdType,
    assetUrl,
    placementAssets,
    videoCard: {
      thumbnailUrl: `${getAssetValue(assets, 'thumbnailUrl') ?? ''}`,
      captionsUrl: `${getAssetValue(assets, 'captionsUrl') ?? getAssetValue(assets, 'closedCaptionsUrl') ?? ''}`,
      companionUrl: `${getAssetValue(assets, 'companionUrl') ?? ''}`,
      videoSourceType,
      duration: `${getAssetValue(assets, 'duration') ?? translationMap.duration ?? ''}`,
    },
    audioCard: {
      companionUrl: `${getAssetValue(assets, 'companionUrl') ?? ''}`,
      script: `${getAssetValue(assets, 'script') ?? translationMap.script ?? ''}`,
      duration: `${getAssetValue(assets, 'duration') ?? translationMap.duration ?? ''}`,
      clickUrl: `${getAssetValue(assets, 'clickUrl') ?? translationMap.clickUrl ?? ''}`,
    },
  };
};

const setAssetValueByKey = (
  assets: EditableAssetTranslation[],
  parentValues: Record<string, unknown>,
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void,
  key: string,
  value: unknown,
) => {
  assets
    .filter(asset => asset.key === key)
    .forEach(asset => {
      const formKey = toAssetFormKey(asset.index, asset.key);
      if (!isEqual(parentValues[formKey], value)) {
        setFieldValue(formKey, value, false);
      }
    });
};

export const syncOffsiteUnifiedBridgeToParentForm = (
  unifiedValues: UnifiedCreativeFormInput,
  assets: EditableAssetTranslation[],
  parentValues: Record<string, unknown>,
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void,
) => {
  const assetUrl = unifiedValues.assetUrl;
  if (assetUrl !== undefined) {
    const primaryUrl = Array.isArray(assetUrl) ? assetUrl[0] : assetUrl;
    setAssetValueByKey(assets, parentValues, setFieldValue, 'url', primaryUrl ?? '');
    setAssetValueByKey(assets, parentValues, setFieldValue, 'assetUrl', primaryUrl ?? '');
  }

  if (unifiedValues.videoCard) {
    const { thumbnailUrl, captionsUrl, companionUrl, duration, videoSourceType } = unifiedValues.videoCard;
    if (thumbnailUrl !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'thumbnailUrl', thumbnailUrl);
    if (captionsUrl !== undefined) {
      setAssetValueByKey(assets, parentValues, setFieldValue, 'captionsUrl', captionsUrl);
      setAssetValueByKey(assets, parentValues, setFieldValue, 'closedCaptionsUrl', captionsUrl);
    }
    if (companionUrl !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'companionUrl', companionUrl);
    if (duration !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'duration', duration);
    if (videoSourceType !== undefined) {
      setAssetValueByKey(assets, parentValues, setFieldValue, 'videoSourceType', videoSourceType);
    }
  }

  if (unifiedValues.audioCard) {
    const { companionUrl, script, duration, clickUrl } = unifiedValues.audioCard;
    if (companionUrl !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'companionUrl', companionUrl);
    if (script !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'script', script);
    if (duration !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'duration', duration);
    if (clickUrl !== undefined) setAssetValueByKey(assets, parentValues, setFieldValue, 'clickUrl', clickUrl);
  }

  if (unifiedValues.placementAssets?.length) {
    const primaryPlacementUrl = unifiedValues.placementAssets
      .map(row => (typeof row.assetUrl === 'string' ? row.assetUrl.trim() : ''))
      .find(Boolean);
    if (primaryPlacementUrl) {
      setAssetValueByKey(assets, parentValues, setFieldValue, 'url', primaryPlacementUrl);
      setAssetValueByKey(assets, parentValues, setFieldValue, 'assetUrl', primaryPlacementUrl);
    }
  }
};

export const supportsOffsiteUnifiedUploadSection = (adType?: string | null): boolean => {
  if (!adType) return false;
  return isUnifiedVideoLikeAdType(adType) || isUnifiedAudioAdType(adType);
};
