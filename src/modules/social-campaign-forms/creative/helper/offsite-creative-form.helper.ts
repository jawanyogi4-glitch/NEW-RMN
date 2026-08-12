import * as yup from 'yup';
import isEqual from 'lodash/isEqual';
import { EditableTypedTranslation } from 'types';
import {
  editableFormValuesToTranslations,
  editableTranslationsToFormValues,
  formatFieldLabel,
} from '../../helpers/dsp-translation-field.helper';
import { isUnifiedAudioAdType, isUnifiedVideoLikeAdType } from '../../helpers/constants';
import { isEditableFieldValueEmpty } from '../../helpers/offsite-campaign-form.helper';

export type EditableAssetTranslation = EditableTypedTranslation & { index: number };

export type CreativeUpdateInputItem = {
  key: string;
  value: unknown;
  index?: number;
};

export const OFFSITE_CREATIVE_FORM_NOTES = {
  creativeSetup: {
    cardTitle: 'Creative Setup',
    cardSubtitle: 'Configure creative metadata and settings passed to the DSP channel.',
  },
  creativeUpload: {
    cardTitle: 'Creative Upload',
    cardSubtitle: 'Configure each asset using the fields provided by the channel.',
  },
} as const;

export const ASSET_FIELD_KEY_SEPARATOR = '::';

export const toAssetFormKey = (index: number, key: string): string => `${index}${ASSET_FIELD_KEY_SEPARATOR}${key}`;

export const parseAssetFormKey = (formKey: string): { index: number; key: string } | null => {
  const separatorIndex = formKey.indexOf(ASSET_FIELD_KEY_SEPARATOR);
  if (separatorIndex === -1) return null;

  const index = Number.parseInt(formKey.slice(0, separatorIndex), 10);
  const key = formKey.slice(separatorIndex + ASSET_FIELD_KEY_SEPARATOR.length);

  if (Number.isNaN(index) || !key) return null;
  return { index, key };
};

export const parseAssetsFromEntityData = (data: unknown): EditableAssetTranslation[] => {
  if (!data || typeof data !== 'object') return [];

  const assets = (data as { assets?: unknown }).assets;
  if (!Array.isArray(assets)) return [];

  return assets
    .filter((asset): asset is EditableAssetTranslation => {
      if (!asset || typeof asset !== 'object') return false;
      const record = asset as EditableAssetTranslation;
      return typeof record.index === 'number' && typeof record.key === 'string';
    })
    .map(asset => ({
      index: asset.index,
      key: asset.key,
      value: asset.value,
      type: asset.type ?? 'OTHER',
      valueType: asset.valueType ?? 'STRING',
      isEditable: Boolean(asset.isEditable),
      possibleValues: asset.possibleValues ?? null,
      isMultiValued: Boolean(asset.isMultiValued),
      overrideCanEditAll: Boolean(asset.overrideCanEditAll),
    }));
};

export const getCreativeStatusFromEntityData = (data: unknown): string | undefined => {
  if (!data || typeof data !== 'object') return undefined;
  const status = (data as { status?: unknown }).status;
  return typeof status === 'string' ? status : undefined;
};

/** Creative ad type must never be editable on channel edit, even when BE marks it editable. */
const NON_EDITABLE_CREATIVE_TRANSLATION_KEYS = new Set(['type', 'adtype', 'ad_type']);

export const isNonEditableCreativeTranslationField = (key: string): boolean =>
  NON_EDITABLE_CREATIVE_TRANSLATION_KEYS.has(key.toLowerCase());

export const getEffectiveFieldEditability = (
  field: EditableTypedTranslation,
  canEditAll: boolean,
  isCreativeAccepted: boolean,
): boolean => {
  if (isCreativeAccepted) return false;
  if (isNonEditableCreativeTranslationField(field.key)) return false;
  if (canEditAll) return true;
  return field.isEditable;
};

export const hasEditableCreativeFormFields = (
  translations: EditableTypedTranslation[],
  assets: EditableAssetTranslation[],
  canEditAll: boolean,
  isCreativeAccepted: boolean,
): boolean => {
  if (isCreativeAccepted) return false;

  const hasEditableTranslation = translations.some(field =>
    getEffectiveFieldEditability(field, canEditAll, isCreativeAccepted),
  );
  const hasEditableAsset = assets.some(asset => getEffectiveFieldEditability(asset, canEditAll, isCreativeAccepted));

  return hasEditableTranslation || hasEditableAsset;
};

export const applyEffectiveEditability = <T extends EditableTypedTranslation>(
  field: T,
  canEditAll: boolean,
  isCreativeAccepted: boolean,
): T => ({
  ...field,
  isEditable: getEffectiveFieldEditability(field, canEditAll, isCreativeAccepted),
});

export const assetsToFormValues = (assets: EditableAssetTranslation[]): Record<string, unknown> => {
  return assets.reduce<Record<string, unknown>>((acc, asset) => {
    acc[toAssetFormKey(asset.index, asset.key)] = asset.value;
    return acc;
  }, {});
};

export const buildOffsiteCreativeFormInitialValues = (
  translations: EditableTypedTranslation[],
  assets: EditableAssetTranslation[],
  timeZone: string,
): Record<string, unknown> => ({
  ...editableTranslationsToFormValues(translations, timeZone),
  ...assetsToFormValues(assets),
});

const CREATIVE_SETUP_FIELD_KEYS = new Set(['name', 'type', 'brand', 'websiteUrl', 'callToAction', 'facebookPageId']);

export const groupOffsiteCreativeFields = (translations: EditableTypedTranslation[]) => {
  const setupFields: EditableTypedTranslation[] = [];
  const otherFields: EditableTypedTranslation[] = [];

  translations.forEach(field => {
    if (CREATIVE_SETUP_FIELD_KEYS.has(field.key)) {
      setupFields.push(field);
    } else {
      otherFields.push(field);
    }
  });

  return { setupFields, otherFields };
};

export const groupOffsiteCreativeAssets = (assets: EditableAssetTranslation[]) => {
  return assets.reduce<Map<number, EditableAssetTranslation[]>>((acc, asset) => {
    const group = acc.get(asset.index) ?? [];
    group.push(asset);
    acc.set(asset.index, group);
    return acc;
  }, new Map());
};

const MEDIA_URL_ASSET_KEYS = new Set([
  'url',
  'assetUrl',
  'imageUrl',
  'mediaUrl',
  'videoUrl',
  'audioUrl',
  'thumbnailUrl',
  'companionUrl',
]);

/** Landing/tracking URLs are typed as URL by DSPs but are not uploadable media assets. */
const NON_MEDIA_URL_ASSET_KEYS = new Set([
  'destinationUrl',
  'trackingUrl',
  'clickUrl',
  'websiteUrl',
  'clickThroughUrl',
]);

export const getOffsiteMediaUploadLabels = (adType?: string, assetKey?: string) => {
  if (assetKey === 'companionUrl' || assetKey === 'thumbnailUrl') {
    return { file: 'Image', url: 'Image URL', accept: 'image/*', upload: 'Upload Image', replace: 'Replace Image' };
  }
  if (isUnifiedAudioAdType(adType) || assetKey === 'audioUrl') {
    return { file: 'Audio', url: 'Audio URL', accept: 'audio/*', upload: 'Upload Audio', replace: 'Replace Audio' };
  }
  if (isUnifiedVideoLikeAdType(adType) || assetKey === 'videoUrl') {
    return { file: 'Video', url: 'Video URL', accept: 'video/*', upload: 'Upload Video', replace: 'Replace Video' };
  }
  return { file: 'Image', url: 'Image URL', accept: 'image/*', upload: 'Upload Image', replace: 'Replace Image' };
};

export const findCreativeSizeAsset = (
  assets: EditableAssetTranslation[],
  index: number,
): EditableAssetTranslation | undefined => assets.find(asset => asset.index === index && asset.key === 'creativeSize');

export const findDurationAsset = (
  assets: EditableAssetTranslation[],
  index: number,
): EditableAssetTranslation | undefined => assets.find(asset => asset.index === index && asset.key === 'duration');

export const isImageCompanionAssetKey = (assetKey?: string): boolean =>
  assetKey === 'companionUrl' || assetKey === 'thumbnailUrl';

const COMPANION_SOURCE_KEYS = ['companionUrl', 'companionBanner', 'supportingAssetUrl'] as const;
const PRIMARY_AUDIO_SOURCE_KEYS = ['audioUrl', 'assetUrl', 'mediaUrl', 'url'] as const;

const readTrimmedFormValue = (formValues: Record<string, unknown>, key: string): string => {
  const raw = formValues[key];
  return typeof raw === 'string' ? raw.trim() : '';
};

const readTrimmedAssetFormValue = (
  assets: EditableAssetTranslation[],
  formValues: Record<string, unknown>,
  index: number,
  key: string,
): string => {
  const match = assets.find(item => item.index === index && item.key === key);
  if (!match) return '';
  const raw = formValues[toAssetFormKey(match.index, match.key)];
  return typeof raw === 'string' ? raw.trim() : '';
};

export const readOffsiteCompanionMediaUrl = (
  assets: EditableAssetTranslation[],
  formValues: Record<string, unknown>,
  assetIndex: number,
): string => {
  for (const key of COMPANION_SOURCE_KEYS) {
    const fromTranslation = readTrimmedFormValue(formValues, key);
    if (fromTranslation) return fromTranslation;

    const fromAsset = readTrimmedAssetFormValue(assets, formValues, assetIndex, key);
    if (fromAsset) return fromAsset;
  }
  return '';
};

const readTrimmedAudioSourceValue = (
  assets: EditableAssetTranslation[],
  formValues: Record<string, unknown>,
  index: number,
  key: string,
): string => {
  const fromAsset = readTrimmedAssetFormValue(assets, formValues, index, key);
  if (fromAsset) return fromAsset;
  return readTrimmedFormValue(formValues, key);
};

/** Resolves the primary audio file URL, excluding companion banner/image URLs. */
export const resolveOffsitePrimaryAudioMediaUrl = (
  asset: EditableAssetTranslation,
  assets: EditableAssetTranslation[],
  formValues: Record<string, unknown>,
  rawUrl = '',
): string => {
  const companionUrl = readOffsiteCompanionMediaUrl(assets, formValues, asset.index);
  const isCompanion = (url: string): boolean => Boolean(companionUrl && url === companionUrl);

  if (rawUrl && !isCompanion(rawUrl)) {
    return rawUrl;
  }

  for (const key of PRIMARY_AUDIO_SOURCE_KEYS) {
    const url = readTrimmedAudioSourceValue(assets, formValues, asset.index, key);
    if (!url || isCompanion(url)) continue;
    return url;
  }

  return '';
};

export const getOffsiteCurrentMediaUrlLabel = (adType?: string, assetKey?: string): string => {
  const labels = getOffsiteMediaUploadLabels(adType, assetKey);
  return `Current ${labels.file} URL:`;
};

export const formatCreativeSizeFromDimensions = (width: number, height: number): string =>
  `${Math.round(width)}x${Math.round(height)}`;

export const applyCreativeSizeForAssetIndex = (
  assets: EditableAssetTranslation[],
  index: number,
  creativeSize: string,
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void,
): void => {
  const sizeAsset = findCreativeSizeAsset(assets, index);
  if (!sizeAsset) return;
  setFieldValue(toAssetFormKey(sizeAsset.index, sizeAsset.key), creativeSize, false);
};

export const clearCreativeSizeForAssetIndex = (
  assets: EditableAssetTranslation[],
  index: number,
  setFieldValue: (key: string, value: unknown, shouldValidate?: boolean) => void,
): void => {
  const sizeAsset = findCreativeSizeAsset(assets, index);
  if (!sizeAsset) return;
  setFieldValue(toAssetFormKey(sizeAsset.index, sizeAsset.key), '', false);
};

export const isAssetMediaUrlField = (asset: EditableAssetTranslation): boolean => {
  if (NON_MEDIA_URL_ASSET_KEYS.has(asset.key)) return false;

  return MEDIA_URL_ASSET_KEYS.has(asset.key) || asset.valueType?.toUpperCase() === 'URL';
};

export const createOffsiteCreativeValidationSchema = (
  translations: EditableTypedTranslation[],
  assets: EditableAssetTranslation[],
  options: { canEditAll: boolean; isCreativeAccepted: boolean },
) => {
  const { canEditAll, isCreativeAccepted } = options;
  const shape: Record<string, yup.AnySchema> = {};

  const shouldValidateField = (field: EditableTypedTranslation) =>
    getEffectiveFieldEditability(field, canEditAll, isCreativeAccepted);

  translations.filter(shouldValidateField).forEach(field => {
    const label = formatFieldLabel(field.key);
    shape[field.key] = yup
      .mixed()
      .test('required', `${label} is required`, value => !isEditableFieldValueEmpty(value, field));
  });

  assets.filter(shouldValidateField).forEach(asset => {
    const label = formatFieldLabel(asset.key);
    shape[toAssetFormKey(asset.index, asset.key)] = yup
      .mixed()
      .test('required', `${label} is required`, value => !isEditableFieldValueEmpty(value, asset));
  });

  return yup.object().shape(shape);
};

const normalizeAssetValueForComparison = (value: unknown, asset: EditableAssetTranslation): unknown => {
  if (asset.isMultiValued || asset.valueType?.toUpperCase() === 'ARRAY') {
    return Array.isArray(value) ? [...value].sort() : [];
  }
  return value;
};

export const getChangedAssetFormFieldKeys = (
  formValues: Record<string, unknown>,
  initialValues: Record<string, unknown>,
  assets: EditableAssetTranslation[],
): string[] => {
  return assets
    .filter(asset => asset.isEditable)
    .map(asset => toAssetFormKey(asset.index, asset.key))
    .filter(formKey => {
      const parsed = parseAssetFormKey(formKey);
      if (!parsed) return false;

      const asset = assets.find(item => item.index === parsed.index && item.key === parsed.key);
      if (!asset) return false;

      const current = normalizeAssetValueForComparison(formValues[formKey], asset);
      const initial = normalizeAssetValueForComparison(initialValues[formKey], asset);
      return !isEqual(current, initial);
    });
};

export const buildCreativeAssetUpdates = (
  formValues: Record<string, unknown>,
  initialValues: Record<string, unknown>,
  assets: EditableAssetTranslation[],
  canEditAll: boolean,
): Array<{ index: number; assetUrl: string }> => {
  return assets
    .filter(asset => isAssetMediaUrlField(asset) && (canEditAll || asset.isEditable))
    .map(asset => {
      const formKey = toAssetFormKey(asset.index, asset.key);
      const current = formValues[formKey];
      const initial = initialValues[formKey];
      if (current === initial || typeof current !== 'string' || !current.trim()) return null;
      return { index: asset.index, assetUrl: current.trim() };
    })
    .filter((item): item is { index: number; assetUrl: string } => item !== null);
};

export const buildCreativeUpdateInput = (
  formValues: Record<string, unknown>,
  initialValues: Record<string, unknown>,
  translations: EditableTypedTranslation[],
  assets: EditableAssetTranslation[],
  timeZone: string,
  canEditAll: boolean,
  isCreativeAccepted: boolean,
): CreativeUpdateInputItem[] => {
  const effectiveTranslations = translations
    .map(field => applyEffectiveEditability(field, canEditAll, isCreativeAccepted))
    .filter(field => field.isEditable);

  // Send full editable field state so backend validation sees current values, not just deltas.
  const translationUpdates = effectiveTranslations.length
    ? editableFormValuesToTranslations(
      formValues,
      translations,
      timeZone,
      effectiveTranslations.map(field => field.key),
    )
    : [];

  const effectiveAssets = assets
    .map(asset => applyEffectiveEditability(asset, canEditAll, isCreativeAccepted))
    .filter(asset => asset.isEditable && !isAssetMediaUrlField(asset));

  const assetUpdates = effectiveAssets.flatMap(asset => {
    const formKey = toAssetFormKey(asset.index, asset.key);
    return [
      {
        key: asset.key,
        value: formValues[formKey],
        index: asset.index,
      },
    ];
  });

  return [...translationUpdates, ...assetUpdates];
};
