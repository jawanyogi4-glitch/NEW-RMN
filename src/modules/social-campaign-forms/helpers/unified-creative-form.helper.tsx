import {
  AdItemType,
  AudioCardInput,
  CallToAction,
  EnumDisplayAssetType,
  Maybe,
  NativeCardConfigInput,
  NativeCardInput,
  UnifiedAdItem,
  UnifiedCampaign,
  UnifiedCreative,
  UnifiedCreativeInput,
  UnifiedPlacementAssetInput,
  VideoCardInput,
  VideoSourceType,
} from 'types';
import logger from '@/common/logger';
import { placementNameFieldsForApi } from './placement-name-payload.util';
import {
  NativeCardConfigFormCard,
  NativeCardConfigFormState,
  NativeCardConfigFormVariable,
  NativeCreativeAuthoringMode,
  UnifiedAudioCardFormInput,
  UnifiedCreativeFormInput,
  UnifiedNativeCardInput,
  UnifiedPlacementAssetFormRow,
  UnifiedProductCardInput,
  UnifiedVideoCardFormInput,
} from './creative-form-type';
import { nativePayloadPlacementRowQualifies } from './native-payload-placement-qualifies.util';

export { nativePayloadPlacementRowQualifies };

export const CREATIVE_CREATE_METHOD = [
  {
    label: 'Create from scratch',
    value: true,
    description: 'Build a fresh creative from scratch and upload your own assets.',
  },
  {
    label: 'Use existing unified',
    value: false,
    description: "Re-use a creative you've built — copy, assets and placements carry over.",
  },
];

/**
 * Best-effort pixel size from the asset URL path/filename (e.g. `1080_1350.png`, `1080×1920.jpg`,
 * URL-encoded `1080%C3%971920`). Used when form rows only have `aspectRatio` and no `dimensions`.
 */
export function deriveCreativeSizeFromAssetUrl(assetUrl: string | undefined | null): string | undefined {
  if (assetUrl == null || typeof assetUrl !== 'string') return undefined;
  const trimmed = assetUrl.trim();
  if (!trimmed) return undefined;
  let pathPart = trimmed;
  const q = pathPart.indexOf('?');
  if (q >= 0) pathPart = pathPart.slice(0, q);
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathPart);
  } catch {
    decoded = pathPart;
  }
  const lastSeg = decoded.split('/').pop() ?? '';
  // WIDTH x HEIGHT: underscore, unicode × (U+00D7), ASCII x/X
  const m = lastSeg.match(/(\d{2,5})[_\u00D7xX](\d{2,5})/);
  if (!m) return undefined;
  const w = parseInt(m[1], 10);
  const h = parseInt(m[2], 10);
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) return undefined;
  return `${w}x${h}`;
}

/** Maps form UI (`dimensions`, pixel fields) to GraphQL `creativeSize` (e.g. `1920x1080`). */
export function resolveCreativeSizeFromPlacementRow(item: UnifiedPlacementAssetFormRow): string | undefined {
  const fromInput = item.creativeSize?.trim();
  if (fromInput) return fromInput;
  const dims = item.dimensions?.trim();
  if (dims) {
    const first = dims
      .split(',')
      .map(s => s.trim())
      .find(Boolean);
    if (first) return first;
  }
  if (item.mainImageWidth != null && item.mainImageHeight != null) {
    const w = Number(item.mainImageWidth);
    const h = Number(item.mainImageHeight);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      return `${Math.round(w)}x${Math.round(h)}`;
    }
  }
  const fromUrl = deriveCreativeSizeFromAssetUrl(item.assetUrl);
  if (fromUrl) return fromUrl;
  return undefined;
}

/**
 * Strips form-only fields and ensures `creativeSize` is set for the API when we have
 * `dimensions` or measured pixel size (create / update creative mutations).
 */
export function sanitizePlacementAssetsForGraphQL(
  placementAssets: UnifiedCreativeInput['placementAssets'] | undefined,
): UnifiedCreativeInput['placementAssets'] {
  if (!placementAssets?.length) return placementAssets;
  return placementAssets
    .filter((row): row is NonNullable<typeof row> => row != null)
    .map(row => {
      const {
        dimensions: _dimensions,
        isPlacementChecked: _isPlacementChecked,
        mainImageWidth: _mainImageWidth,
        mainImageHeight: _mainImageHeight,
        ...rest
      } = row as UnifiedPlacementAssetFormRow;
      const creativeSize = resolveCreativeSizeFromPlacementRow(row as UnifiedPlacementAssetFormRow);
      return {
        ...rest,
        ...(creativeSize ? { creativeSize } : {}),
      } as UnifiedPlacementAssetInput;
    });
}

/** Shared by DISPLAY and VIDEO payload transformers. */
export function buildPlacementAssetsFromFormValues(
  values: UnifiedCreativeFormInput,
): NonNullable<UnifiedCreativeInput['placementAssets']> | undefined {
  const generatePlacementsArray = (values as { generatePlacements?: string[] })?.generatePlacements;
  const hasGeneratePlacements = Array.isArray(generatePlacementsArray) && generatePlacementsArray.length > 0;

  const selectedPlacementIds = hasGeneratePlacements ? new Set(generatePlacementsArray.map(String)) : new Set<string>();

  const modernList: UnifiedPlacementAssetFormRow[] = Array.isArray(values?.placementAssets)
    ? values.placementAssets
    : [];

  const placementAssetsFromModern =
    modernList.length > 0
      ? modernList
          .filter(item => {
            if (item.isPlacementChecked === false) return false;
            return Boolean(item?.assetUrl && String(item.assetUrl).trim().length > 0);
          })
          .map(item => {
            const creativeSize = resolveCreativeSizeFromPlacementRow(item);
            const baseAsset: UnifiedPlacementAssetInput = {
              placementId: String(item.placementId ?? (item as { placement_id?: string }).placement_id ?? ''),
              assetUrl: String(item.assetUrl ?? (item as { asset_url?: string }).asset_url ?? ''),
              ...placementNameFieldsForApi(item),
              ...(creativeSize ? { creativeSize } : {}),
              ...(item.aspectRatio ? { aspectRatio: item.aspectRatio } : {}),
              ...(item.assetType ? { assetType: item.assetType } : {}),
              ...(item.backupImageUrl ? { backupImageUrl: item.backupImageUrl } : {}),
            };
            if (item.templateId || item.templateVariables || item.creativeStudioTemplateId) {
              return {
                ...baseAsset,
                templateId: item.templateId,
                templateVariables: item.templateVariables,
                creativeStudioTemplateId: item.creativeStudioTemplateId,
              };
            }
            return baseAsset;
          })
      : [];

  const placementAssetsFromLegacy = Array.isArray(values?.placementAssets)
    ? values.placementAssets
        .filter(item => {
          if (item.isPlacementChecked === false) return false;
          const hasAssetUrl = item?.assetUrl && String(item.assetUrl).trim().length > 0;
          if (!hasGeneratePlacements) {
            logger.debug(`  FALLBACK MODE - Including placement_id: ${item.placementId} with asset_url`);
            return hasAssetUrl;
          }
          const placementId = String(item.placementId ?? (item as { placement_id?: string }).placement_id ?? '');
          const hasPlacementId = selectedPlacementIds.has(placementId);

          return hasPlacementId && hasAssetUrl;
        })
        .map(item => {
          const creativeSize = resolveCreativeSizeFromPlacementRow(item);
          const baseAsset: UnifiedPlacementAssetInput = {
            placementId: String(item.placementId ?? (item as { placement_id?: string }).placement_id ?? ''),
            assetUrl: String(item.assetUrl ?? (item as { asset_url?: string }).asset_url ?? ''),
            ...placementNameFieldsForApi(item),
            ...(creativeSize ? { creativeSize } : {}),
            ...(item.aspectRatio ? { aspectRatio: item.aspectRatio } : {}),
          };

          if (item.templateId || item.templateVariables || item.creativeStudioTemplateId) {
            return {
              ...baseAsset,
              templateId: item.templateId,
              templateVariables: item.templateVariables,
              creativeStudioTemplateId: item.creativeStudioTemplateId,
            };
          }

          return baseAsset;
        })
    : [];

  if (placementAssetsFromModern.length > 0) {
    return placementAssetsFromModern as NonNullable<UnifiedCreativeInput['placementAssets']>;
  }
  if (placementAssetsFromLegacy.length > 0) {
    return placementAssetsFromLegacy as NonNullable<UnifiedCreativeInput['placementAssets']>;
  }
  return undefined;
}

export function getDefaultVideoCardForm(): UnifiedVideoCardFormInput {
  return {
    videoSourceType: VideoSourceType.Video,
    aspectRatio: '',
    captionsUrl: '',
    companionUrl: '',
    thumbnailUrl: '',
    skippable: false,
    soundOffReady: false,
    duration: undefined,
  };
}

export function getDefaultAudioCardForm(): UnifiedAudioCardFormInput {
  return {
    companionUrl: '',
    script: '',
    duration: '',
    clickUrl: '',
  };
}
/** True when the current template value is empty or looks like a default label (so Ad Description can replace it). */
function shouldReplaceNativeTemplateSlot(key: string, curStr: string): boolean {
  if (!curStr) return true;
  const v = curStr.trim().toLowerCase();
  const keyNorm = key.replace(/_/g, '').toLowerCase();
  if (v === key.toLowerCase()) return true;
  if (keyNorm === 'title' && v === 'title') return true;
  if (keyNorm === 'description' && v === 'description') return true;
  if (keyNorm === 'body' && v === 'body') return true;
  if (keyNorm === 'headline' && v === 'headline') return true;
  if (keyNorm === 'cta' && v === 'cta') return true;
  return false;
}

/**
 * Merges shared "Ad Description" fields into each placement's native template variables.
 * Offsite templates often expect copy on the card JSON; values may only exist on the creative root in the form.
 */
export function mergeCreativeCopyIntoNativeTemplateVariables(
  templateVars: unknown,
  values: Pick<UnifiedCreativeFormInput, 'body' | 'headline' | 'description' | 'destinationUrl' | 'callToAction'>,
): Record<string, unknown> {
  const base =
    templateVars && typeof templateVars === 'object' && !Array.isArray(templateVars)
      ? { ...(templateVars as Record<string, unknown>) }
      : {};

  const applyField = (raw: unknown, keys: string[]) => {
    const str = typeof raw === 'string' ? raw.trim() : raw != null && typeof raw !== 'object' ? String(raw).trim() : '';
    if (!str) return;
    let matchedExisting = false;
    for (const k of keys) {
      if (!Object.prototype.hasOwnProperty.call(base, k)) continue;
      matchedExisting = true;
      const cur = base[k];
      const curStr =
        typeof cur === 'string' ? cur.trim() : cur != null && typeof cur !== 'object' ? String(cur).trim() : '';
      if (!curStr || shouldReplaceNativeTemplateSlot(k, curStr)) base[k] = str;
    }
    if (!matchedExisting && keys.length) base[keys[0]] = str;
  };

  applyField(values.body, [
    'body',
    'Body',
    'txt_body',
    'long_description',
    'longDescription',
    'primary_text',
    'primaryText',
  ]);
  applyField(values.headline, ['headline', 'Headline', 'title', 'short_title', 'shortTitle']);
  applyField(values.description, ['description', 'Description', 'subtitle', 'short_description', 'shortDescription']);
  applyField(values.destinationUrl, [
    'destinationUrl',
    'destination_url',
    'landing_page',
    'landingPage',
    'click_url',
    'clickUrl',
    'url',
  ]);
  applyField(values.callToAction, ['callToAction', 'call_to_action', 'cta', 'CTA']);

  return base;
}

export function mapVideoCardFormToPayload(vc: UnifiedVideoCardFormInput | undefined): VideoCardInput | undefined {
  if (!vc) return undefined;
  const out: VideoCardInput = {};
  if (vc.videoSourceType) {
    out.videoSourceType = vc.videoSourceType;
  }
  if (vc.aspectRatio?.trim()) {
    out.aspectRatio = vc.aspectRatio.trim();
  }
  if (vc.captionsUrl?.trim()) {
    out.captionsUrl = vc.captionsUrl.trim();
  }
  if (vc.companionUrl?.trim()) {
    out.companionUrl = vc.companionUrl.trim();
  }
  if (vc.thumbnailUrl?.trim()) {
    out.thumbnailUrl = vc.thumbnailUrl.trim();
  }
  if (vc.skippable != null) {
    out.skippable = vc.skippable;
  }
  if (vc.soundOffReady != null) {
    out.soundOffReady = vc.soundOffReady;
  }
  if (vc.socialEligible != null) {
    out.socialEligible = vc.socialEligible;
  }
  if (vc.vastVersion != null) {
    out.vastVersion = vc.vastVersion;
  }
  if (vc.duration !== undefined && vc.duration !== '') {
    const d = Number(vc.duration);
    if (Number.isFinite(d)) {
      out.duration = Math.round(d);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function mapAudioCardFormToPayload(ac: UnifiedAudioCardFormInput | undefined): AudioCardInput | undefined {
  if (!ac) return undefined;
  const out: AudioCardInput = {};
  if (ac.companionUrl?.trim()) {
    out.companionUrl = ac.companionUrl.trim();
  }
  if (ac.script?.trim()) {
    out.script = ac.script.trim();
  }
  if (ac.clickUrl?.trim()) {
    out.clickUrl = ac.clickUrl.trim();
  }
  if (ac.duration !== undefined && ac.duration !== '') {
    const d = Number(ac.duration);
    if (Number.isFinite(d)) {
      out.duration = Math.round(d);
    }
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

function firstPlacementAssetUrl(placementAssets: UnifiedCreativeFormInput['placementAssets']): string {
  if (!Array.isArray(placementAssets)) {
    return '';
  }
  for (const row of placementAssets) {
    if (row.isPlacementChecked === false) continue;
    const u = typeof row?.assetUrl === 'string' ? row.assetUrl.trim() : '';
    if (u) {
      return u;
    }
  }
  return '';
}

export interface CreativeFieldConfig {
  showHeadline: boolean;
  showDescription: boolean;
  showCallToAction: boolean;
  showClickUrl: boolean;
  showTrackingUrl: boolean;
  showDestinationUrl: boolean;
  showAssetUrl: boolean;
  showNativeCard: boolean;
  showProductCard: boolean;
  showPrice: boolean;
  showReviews: boolean;
  showTemplateFields: boolean;
  showConversionEventType: boolean;
  cardTitle: string;
  mediaType: 'image' | 'video';
}

type AdType = 'VIDEO' | 'CTV' | 'NATIVE' | 'PRODUCT' | 'DISPLAY' | 'AUDIO';

export type BaseCreativePayload = {
  adItemId?: string;
  adType?: string;
  name?: string;
  size?: string[];
  conversionEventType?: string;
  impressionTrackingUrls?: string[];
  favoriteName?: string | null;
  sourceId?: number | null;
};

type PayloadTransformer = (values: UnifiedCreativeFormInput, basePayload: BaseCreativePayload) => UnifiedCreativeInput;

const audioLikePayloadTransformer: PayloadTransformer = (values, base) => {
  const placementAssets = buildPlacementAssetsFromFormValues(values);
  const assetUrl =
    firstPlacementAssetUrl(values.placementAssets) ||
    (Array.isArray(values.assetUrl) ? values.assetUrl[0] || '' : String(values.assetUrl || '').trim());
  const audioCardPayload = mapAudioCardFormToPayload(values.audioCard);
  return {
    ...base,
    placementAssets: placementAssets && placementAssets.length > 0 ? placementAssets : undefined,
    assetUrl: assetUrl || undefined,
    headline: values.headline || '',
    description: values.description || '',
    body: values.body || '',
    clickUrl: values.clickUrl || '',
    trackingUrl: values.trackingUrl || '',
    destinationUrl: values.destinationUrl || '',
    callToAction: values.callToAction || '',
    conversionEventType: values.conversionEventType || '',
    audioCard: audioCardPayload,
  };
};

const videoLikePayloadTransformer: PayloadTransformer = (values, base) => {
  const placementAssets = buildPlacementAssetsFromFormValues(values);
  const sourceType = values.videoCard?.videoSourceType || VideoSourceType.Video;
  let assetUrl = '';
  if (sourceType === VideoSourceType.VastTag) {
    assetUrl = String(values.assetUrl || '').trim();
  } else {
    assetUrl =
      firstPlacementAssetUrl(values.placementAssets) ||
      (Array.isArray(values.assetUrl) ? values.assetUrl[0] || '' : String(values.assetUrl || '').trim());
  }
  const videoCardPayload = mapVideoCardFormToPayload(values.videoCard);
  return {
    ...base,
    placementAssets: placementAssets && placementAssets.length > 0 ? placementAssets : undefined,
    assetUrl: assetUrl || undefined,
    headline: values.headline || '',
    description: values.description || '',
    body: values.body || '',
    clickUrl: values.clickUrl || '',
    trackingUrl: values.trackingUrl || '',
    destinationUrl: values.destinationUrl || '',
    callToAction: values.callToAction || '',
    conversionEventType: values.conversionEventType || '',
    videoCard: videoCardPayload,
  };
};

/**
 * Build the `nativeCards[]` payload from the cards-config UI state. Each form card maps 1:1 to a
 * `NativeCardInput` with only `nativeCardConfig` filled out (the dedicated NATIVE mutation reads
 * `nativeCardConfig.templateType` + `nativeCardConfig.variables`).
 * Returns `null` when there is nothing to send so callers can fall through to the legacy flow.
 */
export function buildNativeCardsConfigPayload(state: NativeCardConfigFormState | undefined): NativeCardInput[] | null {
  if (!state?.cardsByKey) return null;
  const entries = Object.values(state.cardsByKey).filter((c): c is NativeCardConfigFormCard =>
    Boolean(c?.templateType && Array.isArray(c.variables)),
  );
  if (entries.length === 0) return null;

  const cards: NativeCardInput[] = [];
  for (const card of entries) {
    const variables = card.variables
      .filter((v): v is NativeCardConfigFormVariable => Boolean(v?.name))
      .map(v => ({
        name: v.name,
        value: typeof v.value === 'string' ? v.value : v.value == null ? '' : String(v.value),
      }));
    if (variables.length === 0) continue;
    const nativeCardConfig: NativeCardConfigInput = {
      templateType: String(card.templateType ?? '').toUpperCase(),
      variables,
    };
    cards.push({ nativeCardConfig });
  }

  return cards.length > 0 ? cards : null;
}

/**
 * Cards mode submits placements as `{placementId}` only — no main asset URL is associated with
 * a placement (template + variables drive the creative on each channel). Filters out unchecked /
 * id-less rows.
 */
function buildNativePlacementIdAssets(
  placementAssets: UnifiedCreativeFormInput['placementAssets'] | undefined,
): UnifiedPlacementAssetInput[] {
  if (!Array.isArray(placementAssets)) return [];
  const out: UnifiedPlacementAssetInput[] = [];
  for (const row of placementAssets) {
    if (row?.isPlacementChecked === false) continue;
    const placementId = String(row?.placementId ?? '').trim();
    if (!placementId) continue;
    out.push({ placementId, ...placementNameFieldsForApi(row) });
  }
  return out;
}

const AD_TYPE_CONFIGS: Record<
  AdType,
  {
    fieldConfig: CreativeFieldConfig;
    initialValues: Partial<UnifiedCreativeFormInput>;
    payloadTransformer: PayloadTransformer;
  }
> = {
  VIDEO: {
    fieldConfig: {
      showHeadline: true,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: true,
      showTrackingUrl: true,
      showDestinationUrl: true,
      showAssetUrl: true,
      showNativeCard: false,
      showProductCard: false,
      showPrice: false,
      showReviews: false,
      showTemplateFields: false,
      showConversionEventType: true,
      cardTitle: 'Video Creative',
      mediaType: 'video',
    },
    initialValues: {
      headline: '',
      description: '',
      body: '',
      callToAction: CallToAction.LearnMore,
      clickUrl: '',
      trackingUrl: '',
      destinationUrl: '',
      assetUrl: '',
      conversionEventType: 'Purchase',
      videoCard: getDefaultVideoCardForm(),
    },
    payloadTransformer: videoLikePayloadTransformer,
  },

  CTV: {
    fieldConfig: {
      showHeadline: true,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: true,
      showTrackingUrl: true,
      showDestinationUrl: true,
      showAssetUrl: true,
      showNativeCard: false,
      showProductCard: false,
      showPrice: false,
      showReviews: false,
      showTemplateFields: false,
      showConversionEventType: true,
      cardTitle: 'CTV Creative',
      mediaType: 'video',
    },
    initialValues: {
      headline: '',
      description: '',
      body: '',
      callToAction: CallToAction.LearnMore,
      clickUrl: '',
      trackingUrl: '',
      destinationUrl: '',
      assetUrl: '',
      conversionEventType: 'Purchase',
      videoCard: getDefaultVideoCardForm(),
    },
    payloadTransformer: videoLikePayloadTransformer,
  },

  NATIVE: {
    fieldConfig: {
      showHeadline: true,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: false,
      showTrackingUrl: false,
      showDestinationUrl: false,
      showAssetUrl: true,
      showNativeCard: true,
      showProductCard: false,
      showPrice: false,
      showReviews: false,
      showTemplateFields: true,
      showConversionEventType: true,
      cardTitle: 'Native Creative',
      mediaType: 'image',
    },
    initialValues: {
      callToAction: CallToAction.LearnMore,
      nativeCards: [
        {
          templateId: '',
          templateName: '',
          assetUrl: '',
          headline: '',
          description: '',
          placementId: '',
          nativeTemplateVariables: '',
          metadata: {} as JSON,
        },
      ],
      conversionEventType: 'Purchase',
      nativeOffsiteTemplate: {
        templateId: '',
        variables: {},
      },
      nativeAuthoringMode: 'templates' as NativeCreativeAuthoringMode,
      nativeCardsConfig: { templateId: '', cardsByKey: {} },
    },
    payloadTransformer: (values, base) => {
      // Templates (cards-config) flow — produces `nativeCards[].nativeCardConfig.{templateType,variables}` as
      // described by `CreateNativeUnifiedCreative`. Takes precedence when the user is in Templates mode.
      const cardsConfigPayload = buildNativeCardsConfigPayload(values.nativeCardsConfig);
      if ((values.nativeAuthoringMode === 'templates' || cardsConfigPayload != null) && cardsConfigPayload != null) {
        const placementAssetIds = buildNativePlacementIdAssets(values.placementAssets);
        return {
          ...base,
          body: values.body || '',
          callToAction: values.callToAction || '',
          headline: values.headline || '',
          description: values.description || '',
          destinationUrl: values.destinationUrl || '',
          templateId: values.nativeCardsConfig?.templateId
            ? Number(values.nativeCardsConfig.templateId) || undefined
            : undefined,
          nativeCards: cardsConfigPayload,
          ...(placementAssetIds.length > 0 ? { placementAssets: placementAssetIds } : {}),
          conversionEventType: base.conversionEventType || values.conversionEventType || 'Purchase',
        };
      }

      const isNativePlacementFlow =
        values.placementAssets &&
        Array.isArray(values.placementAssets) &&
        values.placementAssets.some(
          (asset: any) => asset.isPlacementChecked !== false && nativePayloadPlacementRowQualifies(asset),
        );

      if (isNativePlacementFlow && values.placementAssets) {
        const nativeCards = values.placementAssets
          .filter((asset: any) => asset.isPlacementChecked !== false && nativePayloadPlacementRowQualifies(asset))
          .map((asset: any) => ({
            placementId: asset.placementId || '',
            templateId: asset.templateId || '',
            nativeTemplateVariables: mergeCreativeCopyIntoNativeTemplateVariables(asset.templateVariables, values),
            iconWidth: asset.iconWidth || null,
            iconHeight: asset.iconHeight || null,
            logoWidth: asset.logoWidth || null,
            logoHeight: asset.logoHeight || null,
            mainImageWidth: asset.mainImageWidth || null,
            mainImageHeight: asset.mainImageHeight || null,
          }));

        return {
          ...base,
          body: values.body || '',
          callToAction: values.callToAction || '',
          headline: values.headline || '',
          description: values.description || '',
          destinationUrl: values.destinationUrl || '',
          nativeCards,
          conversionEventType: base.conversionEventType || values.conversionEventType || 'Purchase',
        };
      }

      // Traditional native cards flow
      return {
        ...base,
        body: values.body || '',
        callToAction: values.callToAction || '',
        headline: values.headline || '',
        description: values.description || '',
        destinationUrl: values.destinationUrl || '',
        nativeCards:
          values.nativeCards && values.nativeCards.length > 0
            ? values.nativeCards.map(item => ({
                templateId: item.templateId || '',
                templateName: item.templateName || '',
                assetUrl: item.assetUrl || '',
                headline: item.headline || '',
                description: item.description || '',
                metadata: item.metadata || {},
                nativeTemplateVariables: mergeCreativeCopyIntoNativeTemplateVariables(
                  normalizeNativeTemplateVariablesRecord(item.nativeTemplateVariables) ?? {},
                  values,
                ),
                placementId: item.placementId || '',
              }))
            : undefined,
        conversionEventType: base.conversionEventType || values.conversionEventType || 'Purchase',
      };
    },
  },

  PRODUCT: {
    fieldConfig: {
      showHeadline: false,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: false,
      showTrackingUrl: false,
      showDestinationUrl: false,
      showAssetUrl: true,
      showNativeCard: false,
      showProductCard: true,
      showPrice: true,
      showReviews: true,
      showTemplateFields: false,
      showConversionEventType: false,
      cardTitle: 'Product Creative',
      mediaType: 'image',
    },
    initialValues: {
      callToAction: CallToAction.LearnMore,
      productCard: {
        id: '',
        name: '',
        assetUrl: '',
        description: '',
        price: '',
        // reviews: [],
        rating: '',
      },
    },
    payloadTransformer: (values, base) => ({
      ...base,
      body: values.body || '',
      callToAction: values.callToAction || '',
      productCard: values.productCard
        ? {
            id: values.productCard.id || '',
            name: values.productCard.name || '',
            assetUrl: values.productCard.assetUrl || '',
            description: values.productCard.description || '',
            price: values.productCard.price || '',
            // reviews:
            //   values.productCard.reviews && values.productCard.reviews.length > 0
            //     ? values.productCard.reviews
            //     : undefined,
            rating: values.productCard.rating || '',
          }
        : undefined,
    }),
  },

  DISPLAY: {
    fieldConfig: {
      showHeadline: true,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: true,
      showTrackingUrl: true,
      showDestinationUrl: true,
      showAssetUrl: false,
      showNativeCard: false,
      showProductCard: false,
      showPrice: false,
      showReviews: false,
      showTemplateFields: false,
      showConversionEventType: true,
      cardTitle: 'Display Creative',
      mediaType: 'image',
    },
    initialValues: {
      headline: '',
      description: '',
      body: '',
      callToAction: CallToAction.LearnMore,
      clickUrl: '',
      trackingUrl: '',
      destinationUrl: '',
      assetUrl: '',
      conversionEventType: 'Purchase',
    },
    payloadTransformer: (values, base) => {
      const placementAssets = buildPlacementAssetsFromFormValues(values);
      return {
        ...base,
        placementAssets,
        headline: values.headline || '',
        description: values.description || '',
        body: values.body || '',
        clickUrl: values.clickUrl || '',
        trackingUrl: values.trackingUrl || '',
        destinationUrl: values.destinationUrl || '',
        callToAction: values.callToAction || '',
        conversionEventType: values.conversionEventType || '',
      };
    },
  },

  AUDIO: {
    fieldConfig: {
      showHeadline: true,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: true,
      showTrackingUrl: true,
      showDestinationUrl: true,
      showAssetUrl: false,
      showNativeCard: false,
      showProductCard: false,
      showPrice: false,
      showReviews: false,
      showTemplateFields: false,
      showConversionEventType: true,
      cardTitle: 'Audio Creative',
      mediaType: 'image',
    },
    initialValues: {
      headline: '',
      description: '',
      body: '',
      callToAction: CallToAction.LearnMore,
      clickUrl: '',
      trackingUrl: '',
      destinationUrl: '',
      assetUrl: '',
      conversionEventType: 'Purchase',
      audioCard: getDefaultAudioCardForm(),
    },
    payloadTransformer: audioLikePayloadTransformer,
  },
};

const DEFAULT_AD_TYPE: AdType = 'DISPLAY';

const getAdTypeConfig = (adType: string | null = '') => {
  const normalizedAdType = (adType?.toUpperCase() || DEFAULT_AD_TYPE) as AdType;
  return AD_TYPE_CONFIGS[normalizedAdType] || AD_TYPE_CONFIGS[DEFAULT_AD_TYPE];
};

export const isValidAdType = (adType: string): adType is AdType => {
  return Object.keys(AD_TYPE_CONFIGS).includes(adType?.toUpperCase());
};
export const UNIFIED_CREATIVE_FORM_INITIAL_VALUES: UnifiedCreativeFormInput = {
  name: '',
  adType: '',
  adItemId: '',
  assetUrl: '',
  body: '',
  callToAction: CallToAction.LearnMore,
  clickUrl: '',
  conversionEventType: 'Purchase',
  description: '',
  destinationUrl: '',
  favoriteName: null,
  sourceId: null,
  headline: '',
  nativeCards: [],
  productCard: undefined,
  size: [],
  trackingUrl: '',
  impressionTrackingUrls: [],
  placementAssets: [],
  displayEnabledPlacementIds: [],
  nativeOffsiteTemplate: undefined,
  nativeAuthoringMode: 'upload',
  nativeCardsConfig: undefined,
};

export const getInitialValuesForAdType = (adType?: string): UnifiedCreativeFormInput => {
  const adTypeConfig = getAdTypeConfig(adType);

  return {
    ...UNIFIED_CREATIVE_FORM_INITIAL_VALUES,
    ...adTypeConfig.initialValues,
  };
};

export const transformFormDataToApiPayload = (
  formData: UnifiedCreativeFormInput,
  adItemId?: string | number,
): UnifiedCreativeInput => {
  if (!adItemId) {
    throw new Error('adItemId is required for payload transformation');
  }

  const adTypeConfig = getAdTypeConfig(formData.adType);

  const basePayload: BaseCreativePayload = {
    adItemId: String(adItemId),
    name: formData.name || undefined,
    size: formData.size ?? undefined,
    adType: formData.adType ?? '',
    conversionEventType: formData.conversionEventType || undefined,
    impressionTrackingUrls: formData.impressionTrackingUrls?.length
      ? (formData.impressionTrackingUrls as string[])
      : undefined,
    favoriteName: formData.sourceId ? null : formData.favoriteName || null,
    ...(!formData.sourceId && formData.favoriteName ? { isFavorite: true } : {}),
    sourceId: formData.sourceId ?? null,
  };

  return adTypeConfig.payloadTransformer(formData, basePayload);
};

type TInitialValueConfigs = {
  campaign?: UnifiedCampaign;
  adItem?: UnifiedAdItem;
};

/** Carter / offsite native template variables may arrive as a JSON string from the API. */
function normalizeNativeTemplateVariablesRecord(raw: unknown): Record<string, unknown> | undefined {
  if (raw == null) return undefined;
  if (typeof raw === 'string') {
    const s = raw.trim();
    if (!s) return undefined;
    try {
      const parsed: unknown = JSON.parse(s);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const o = parsed as Record<string, unknown>;
        return Object.keys(o).length > 0 ? o : undefined;
      }
      return undefined;
    } catch {
      return undefined;
    }
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const o = raw as Record<string, unknown>;
    return Object.keys(o).length > 0 ? o : undefined;
  }
  return undefined;
}

function hasNativeTemplateVariables(raw: unknown): boolean {
  return normalizeNativeTemplateVariablesRecord(raw) != null;
}

/** Offsite native template id may live on the creative, on native cards, or on placement assets. */
function resolveOffsiteNativeTemplateIdFromCreative(prevData: Maybe<UnifiedCreative>): string {
  if (!prevData) return '';
  const root = (prevData as { templateId?: string | number | null }).templateId;
  if (root != null && String(root).trim() !== '') return String(root);
  for (const card of prevData.nativeCards ?? []) {
    const tid = (card as { templateId?: string | null })?.templateId;
    if (tid != null && String(tid).trim() !== '') return String(tid);
  }
  const withTpl = prevData.placementAssets?.find(a => {
    const tid = (a as { templateId?: string | null })?.templateId;
    return tid != null && String(tid).trim() !== '';
  });
  if (withTpl) return String((withTpl as { templateId?: string }).templateId ?? '');
  return '';
}

function nativePlacementRowCheckedFromServer(asset: {
  assetUrl?: string | null | undefined;
  templateVariables?: unknown;
}): boolean {
  const hasUrl = Boolean(asset?.assetUrl != null && String(asset.assetUrl).trim());
  return hasUrl || hasNativeTemplateVariables(asset?.templateVariables);
}

/**
 * Native **templates (cards-config)** payloads persist selected placements as `{ placementId }`
 * only (`buildNativePlacementIdAssets`). Those rows have no `assetUrl` / `templateVariables`, so
 * `nativePlacementRowCheckedFromServer` alone would leave Manage Placements unchecked on edit.
 */
function isNativeOffsiteTemplatesPlacementIdOnlyRow(asset: unknown): boolean {
  if (asset == null || typeof asset !== 'object') return false;
  const o = asset as Record<string, unknown>;
  const placementId = readPlacementAssetIdFromServerPayload(asset);
  if (!placementId) return false;
  if (String(readPlacementAssetUrlFromServerPayload(asset)).trim()) return false;
  const tvNorm = normalizeNativeTemplateVariablesRecord(o.templateVariables ?? o.template_variables);
  if (tvNorm != null && Object.keys(tvNorm).length > 0) return false;
  const tid = o.templateId ?? o.template_id;
  if (tid != null && String(tid).trim() !== '') return false;
  return true;
}

/** Some responses still use snake_case; normalize so placement UI can match tree IDs. */
function readPlacementAssetIdFromServerPayload(asset: unknown): string {
  if (asset == null || typeof asset !== 'object') return '';
  const o = asset as Record<string, unknown>;
  const raw = o.placementId ?? o.placement_id;
  if (raw == null) return '';
  const s = String(raw).trim();
  return s;
}

function readPlacementAssetUrlFromServerPayload(asset: unknown): string {
  if (asset == null || typeof asset !== 'object') return '';
  const o = asset as Record<string, unknown>;
  const raw = o.assetUrl ?? o.asset_url;
  return typeof raw === 'string' ? raw : '';
}

function readAspectRatioFromServerPayload(asset: unknown): string | undefined {
  if (asset == null || typeof asset !== 'object') return undefined;
  const o = asset as Record<string, unknown>;
  const raw = o.aspectRatio ?? o.aspect_ratio;
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim();
  return s || undefined;
}

function readPlacementNameFromServerPayload(asset: unknown): string | undefined {
  if (asset == null || typeof asset !== 'object') return undefined;
  const o = asset as Record<string, unknown>;
  const raw = o.placementName ?? o.placement_name;
  if (typeof raw !== 'string') return undefined;
  const s = raw.trim();
  return s || undefined;
}

/**
 * AUDIO (and single-file VIDEO/CTV) often store the file on `assetUrl` while placement rows only carry IDs.
 * Without this, Manage Placement checkboxes stay off even though the creative already has media.
 */
function hydratePlacementRowsFromMainCreativeAsset(options: {
  rows: UnifiedCreativeFormInput['placementAssets'];
  creativeType: string | null | undefined;
  mainAssetUrl: string | null | undefined;
}): UnifiedCreativeFormInput['placementAssets'] {
  const { rows, creativeType, mainAssetUrl } = options;
  if (!Array.isArray(rows) || rows.length === 0) return rows;

  const main = typeof mainAssetUrl === 'string' ? mainAssetUrl.trim() : '';
  if (!main) return rows;

  const typeUpper = String(creativeType || '').toUpperCase();
  const everyRowMissingUrl = rows.every(r => !String(r?.assetUrl ?? '').trim());
  const shouldAttachMainToEmptyRows =
    typeUpper === 'AUDIO' || ((typeUpper === 'VIDEO' || typeUpper === 'CTV') && everyRowMissingUrl);

  if (!shouldAttachMainToEmptyRows) return rows;

  return rows.map(r => {
    const rowUrl = String(r?.assetUrl ?? '').trim();
    if (rowUrl) {
      return {
        ...r,
        isPlacementChecked: nativePlacementRowCheckedFromServer({
          assetUrl: rowUrl,
          templateVariables: r.templateVariables,
        }),
      };
    }
    const pid = String(r?.placementId ?? '').trim();
    if (!pid) return r;
    return {
      ...r,
      assetUrl: main,
      isPlacementChecked: true,
    };
  });
}

function buildAudioPlacementAssetsFromAdItemInventory(
  adItem: UnifiedAdItem | undefined,
  mainAssetUrl: string,
): UnifiedPlacementAssetFormRow[] {
  const placements = adItem?.inventory?.placements;
  if (!Array.isArray(placements) || placements.length === 0) return [];
  const main = mainAssetUrl.trim();
  if (!main) return [];

  const rows: UnifiedPlacementAssetFormRow[] = [];
  for (const p of placements) {
    const gid = (p as { groupId?: string | null })?.groupId;
    if (gid == null) continue;
    const id = String(gid).trim();
    if (!id) continue;
    const placementName =
      typeof (p as { name?: string | null }).name === 'string'
        ? (p as { name?: string }).name?.trim()
        : typeof (p as { placementName?: string | null }).placementName === 'string'
        ? (p as { placementName?: string }).placementName?.trim()
        : undefined;
    rows.push({
      placementId: id,
      assetUrl: main,
      isPlacementChecked: true,
      ...(placementName ? { placementName } : {}),
    });
  }
  return rows;
}

function isNativePlacementRowEnabledForDisplay(row: {
  isPlacementChecked?: boolean;
  assetUrl?: string | null | undefined;
  templateVariables?: unknown;
}): boolean {
  if (row.isPlacementChecked === false) return false;
  if (row.isPlacementChecked === true) return true;
  return nativePlacementRowCheckedFromServer(row);
}

export const getUnifiedCreativeInitialValues = async (
  prevData?: Maybe<UnifiedCreative>,
  configs: TInitialValueConfigs = {},
): Promise<UnifiedCreativeFormInput> => {
  const { adItem } = configs;

  // If we have an adType and no previous data, use type-specific initial values
  if (!!adItem?.adTypes.length && !prevData) {
    const adItemType = (adItem.adTypes?.[0] || adItem.adType) as string;
    const adTypeInitialValues = getInitialValuesForAdType(adItemType);
    return {
      ...adTypeInitialValues,
      adType: adItemType,
      adItemId: String(adItem.id || ''),
    };
  }

  if (prevData) {
    const isNativeCreative = String(prevData.type || '').toUpperCase() === 'NATIVE';

    /** Edit hydrate for offsite native templates: cards carry `nativeCardConfig`, placements are id-only on the wire. */
    const nativeUsesNativeCardConfigOnEdit =
      isNativeCreative &&
      !!prevData.nativeCards?.length &&
      prevData.nativeCards.some(c => Boolean((c as { nativeCardConfig?: unknown | null })?.nativeCardConfig));

    const carterFromNativeCards =
      isNativeCreative &&
      !!prevData.nativeCards?.length &&
      prevData.nativeCards.some(card => hasNativeTemplateVariables((card as any)?.nativeTemplateVariables));

    const carterFromPlacementAssets =
      isNativeCreative &&
      !!prevData.placementAssets?.length &&
      prevData.placementAssets.some(
        asset => Boolean((asset as any)?.templateId) && hasNativeTemplateVariables((asset as any)?.templateVariables),
      );

    const isCarterDspEdit = carterFromNativeCards || carterFromPlacementAssets;

    let nativeCardsData: UnifiedNativeCardInput[] = [];
    if (isCarterDspEdit) {
      nativeCardsData = [];
    } else {
      nativeCardsData = (prevData.nativeCards as UnifiedNativeCardInput[]) || [];
    }

    let placementAssetsForForm: UnifiedCreativeFormInput['placementAssets'] =
      prevData.placementAssets?.map(asset => {
        const raw = asset as Record<string, unknown>;
        const placementId = readPlacementAssetIdFromServerPayload(asset);
        const assetUrl = readPlacementAssetUrlFromServerPayload(asset);
        const templateVariables = normalizeNativeTemplateVariablesRecord(raw.templateVariables);
        const aspectRatio =
          (typeof (asset as { aspectRatio?: string }).aspectRatio === 'string' &&
            (asset as { aspectRatio?: string }).aspectRatio?.trim()) ||
          readAspectRatioFromServerPayload(asset);
        return {
          placementId,
          assetUrl,
          ...placementNameFieldsForApi({ placementName: readPlacementNameFromServerPayload(asset) }),
          aspectRatio: aspectRatio || undefined,
          templateId: (asset as { templateId?: string }).templateId,
          templateVariables,
          creativeStudioTemplateId: (asset as { creativeStudioTemplateId?: string }).creativeStudioTemplateId,
          dimensions:
            (asset as { dimensions?: string }).dimensions ||
            (asset as { creativeSize?: string }).creativeSize?.trim() ||
            undefined,
          isPlacementChecked:
            nativePlacementRowCheckedFromServer({
              assetUrl,
              templateVariables,
            }) ||
            (nativeUsesNativeCardConfigOnEdit && isNativeOffsiteTemplatesPlacementIdOnlyRow(asset)),
          ...((asset as { assetType?: string }).assetType
            ? { assetType: (asset as { assetType?: string }).assetType as EnumDisplayAssetType }
            : {}),
          ...((asset as { backupImageUrl?: string }).backupImageUrl
            ? { backupImageUrl: (asset as { backupImageUrl?: string }).backupImageUrl }
            : {}),
        };
      }) ?? [];

    placementAssetsForForm = hydratePlacementRowsFromMainCreativeAsset({
      rows: placementAssetsForForm,
      creativeType: prevData.type,
      mainAssetUrl: prevData.assetUrl,
    });

    const typeUpperForPlacements = String(prevData.type || '').toUpperCase();
    const mainCreativeUrlTrimmed =
      typeof prevData.assetUrl === 'string' && prevData.assetUrl.trim() ? prevData.assetUrl.trim() : '';
    if (
      typeUpperForPlacements === 'AUDIO' &&
      (!placementAssetsForForm || placementAssetsForForm.length === 0) &&
      mainCreativeUrlTrimmed
    ) {
      const fromInventory = buildAudioPlacementAssetsFromAdItemInventory(adItem, mainCreativeUrlTrimmed);
      if (fromInventory.length > 0) {
        placementAssetsForForm = fromInventory;
      }
    }

    let nativeOffsiteTemplateForForm: UnifiedCreativeFormInput['nativeOffsiteTemplate'] = undefined;

    if (carterFromNativeCards && prevData.nativeCards?.length) {
      placementAssetsForForm = prevData.nativeCards.map((card: any) => {
        const tv = normalizeNativeTemplateVariablesRecord(card.nativeTemplateVariables) ?? {};
        return {
          placementId: String(card.placementId ?? ''),
          assetUrl: typeof card.assetUrl === 'string' ? card.assetUrl.trim() : '',
          aspectRatio: card.aspectRatio || undefined,
          templateId: String(card.templateId ?? ''),
          templateVariables: tv,
          isPlacementChecked: true,
          mainImageWidth: card.mainImageWidth,
          mainImageHeight: card.mainImageHeight,
        };
      });
      const firstCard = prevData.nativeCards[0] as any;
      nativeOffsiteTemplateForForm = {
        templateId: String(firstCard?.templateId ?? ''),
        variables: {
          ...(normalizeNativeTemplateVariablesRecord(firstCard?.nativeTemplateVariables) ?? {}),
        } as Record<string, unknown>,
      };
    } else if (carterFromPlacementAssets && !carterFromNativeCards && prevData.placementAssets?.length) {
      const firstWithTemplate = prevData.placementAssets.find(
        a => Boolean((a as any)?.templateId) && hasNativeTemplateVariables((a as any)?.templateVariables),
      );
      if (firstWithTemplate) {
        nativeOffsiteTemplateForForm = {
          templateId: String((firstWithTemplate as any).templateId ?? ''),
          variables: {
            ...(normalizeNativeTemplateVariablesRecord((firstWithTemplate as any).templateVariables) ?? {}),
          } as Record<string, unknown>,
        };
      }
    } else if (isNativeCreative && !nativeOffsiteTemplateForForm && prevData.placementAssets?.length) {
      const firstWithTemplate = prevData.placementAssets.find(
        a => Boolean((a as any)?.templateId) && hasNativeTemplateVariables((a as any)?.templateVariables),
      );
      if (firstWithTemplate) {
        nativeOffsiteTemplateForForm = {
          templateId: String((firstWithTemplate as any).templateId ?? ''),
          variables: {
            ...(normalizeNativeTemplateVariablesRecord((firstWithTemplate as any).templateVariables) ?? {}),
          } as Record<string, unknown>,
        };
      }
    }

    const displayEnabledPlacementIdsNative =
      isNativeCreative && Array.isArray(placementAssetsForForm) && placementAssetsForForm.length > 0
        ? placementAssetsForForm
            .filter(row => isNativePlacementRowEnabledForDisplay(row))
            .map(r => String(r.placementId ?? ''))
            .filter(Boolean)
        : undefined;

    // Templates-mode hydration: when the server returns `nativeCards[].nativeCardConfig`, rebuild the
    // cards-config form state and surface the creative in Templates mode so it round-trips on edit.
    const nativeCardsConfigForForm: NativeCardConfigFormState | undefined = (() => {
      if (!isNativeCreative || !prevData.nativeCards?.length) return undefined;
      const cardsByKey: Record<string, NativeCardConfigFormCard> = {};
      let leadAssigned = false;
      let generalCount = 0;
      type ServerNativeCardConfig = {
        templateType?: string | null;
        variables?: Array<{ name?: string | null; value?: string | null } | null> | null;
      };
      for (const card of prevData.nativeCards) {
        const cfg = (card as { nativeCardConfig?: ServerNativeCardConfig | null })?.nativeCardConfig;
        if (!cfg) continue;
        const templateType = String(cfg.templateType ?? '').toUpperCase();
        const isLead = templateType === 'LEAD';
        let key: string;
        if (isLead && !leadAssigned) {
          key = 'lead';
          leadAssigned = true;
        } else {
          generalCount += 1;
          key = generalCount === 1 ? 'featured' : `card-${generalCount}`;
        }
        cardsByKey[key] = {
          templateType,
          variables: (cfg.variables ?? [])
            .filter((v): v is { name?: string | null; value?: string | null } => v != null)
            .map(v => ({
              name: String(v.name ?? ''),
              value: v.value == null ? '' : String(v.value),
            }))
            .filter(v => v.name.length > 0),
        };
      }
      if (Object.keys(cardsByKey).length === 0) return undefined;
      const templateId = resolveOffsiteNativeTemplateIdFromCreative(prevData);
      return { templateId, cardsByKey };
    })();

    const mappedPrevData: UnifiedCreativeFormInput = {
      ...UNIFIED_CREATIVE_FORM_INITIAL_VALUES,
      adType: prevData.type || '',
      name: prevData.name || '',
      adItemId: String(prevData.adItemId || adItem?.id || ''),
      assetUrl: prevData.assetUrl || '',
      body: prevData.body || '',
      callToAction: prevData.callToAction || CallToAction.LearnMore,
      clickUrl: prevData.clickUrl || '',
      conversionEventType: prevData.conversionEventType || 'Purchase',
      description: prevData.description || '',
      impressionTrackingUrls: prevData.impressionTrackingUrls || [],
      destinationUrl: prevData.destinationUrl || '',
      favoriteName: prevData.favoriteName || null,
      sourceId: prevData.sourceId || null,
      headline: prevData.headline || '',
      nativeCards: nativeCardsData as any,
      productCard: (prevData.productCard as UnifiedProductCardInput) || undefined,
      size: prevData.size || [],
      trackingUrl: prevData.trackingUrl || '',
      placementAssets: placementAssetsForForm,
      ...(displayEnabledPlacementIdsNative != null && displayEnabledPlacementIdsNative.length > 0
        ? { displayEnabledPlacementIds: displayEnabledPlacementIdsNative }
        : {}),
      nativeOffsiteTemplate: nativeOffsiteTemplateForForm,
      nativeAuthoringMode: nativeCardsConfigForForm ? ('templates' as NativeCreativeAuthoringMode) : 'upload',
      nativeCardsConfig: nativeCardsConfigForForm,
      videoCard:
        prevData.videoCard != null
          ? {
              videoSourceType:
                prevData.videoCard.videoSourceType ??
                ((prevData.placementAssets?.[0] as { assetType?: string })?.assetType === 'THIRD_PARTY_TAG'
                  ? VideoSourceType.VastTag
                  : VideoSourceType.Video),
              aspectRatio: prevData.videoCard.aspectRatio ?? '',
              captionsUrl: prevData.videoCard.captionsUrl ?? '',
              companionUrl: prevData.videoCard.companionUrl ?? '',
              thumbnailUrl: prevData.videoCard.thumbnailUrl ?? '',
              skippable: prevData.videoCard.skippable ?? false,
              soundOffReady: prevData.videoCard.soundOffReady ?? false,
              duration:
                prevData.videoCard.duration != null && prevData.videoCard.duration !== undefined
                  ? Number(prevData.videoCard.duration)
                  : undefined,
              vastVersion: prevData.videoCard.vastVersion ?? undefined,
              socialEligible: prevData.videoCard.socialEligible ?? undefined,
            }
          : prevData.type === 'VIDEO' || prevData.type === 'CTV'
          ? getDefaultVideoCardForm()
          : undefined,
      audioCard:
        prevData.audioCard != null
          ? {
              companionUrl: prevData.audioCard.companionUrl ?? '',
              script: prevData.audioCard.script ?? '',
              clickUrl: prevData.audioCard.clickUrl ?? '',
              duration:
                prevData.audioCard.duration != null && prevData.audioCard.duration !== undefined
                  ? Number(prevData.audioCard.duration)
                  : '',
            }
          : String(prevData.type || '').toUpperCase() === 'AUDIO'
          ? getDefaultAudioCardForm()
          : undefined,
    };

    return mappedPrevData;
  }

  return { ...UNIFIED_CREATIVE_FORM_INITIAL_VALUES };
};

export const getUnifiedCreativePayload = (values: UnifiedCreativeFormInput, adItemId: string): UnifiedCreativeInput => {
  return transformFormDataToApiPayload(values, adItemId);
};

export const getCreativeFieldConfig = (adType?: string): CreativeFieldConfig => {
  const adTypeConfig = getAdTypeConfig(adType);
  return adTypeConfig.fieldConfig;
};

export const AD_TYPES = Object.keys(AD_TYPE_CONFIGS) as AdType[];

export const getImagesByAdType = (adType: string | undefined, values: UnifiedCreativeFormInput): string[] => {
  switch (adType) {
    case 'NATIVE':
      return (values.nativeCards?.map(item => item.assetUrl).filter(Boolean) as string[]) || [];
    case 'PRODUCT':
      return values.productCard?.assetUrl ? [values.productCard.assetUrl] : [];
    case 'VIDEO':
    case 'CTV':
    case 'AUDIO': {
      const fromPlacements =
        values.placementAssets?.map(item => item.assetUrl ?? '').filter((u): u is string => Boolean(u && u.trim())) ||
        [];
      if (fromPlacements.length > 0) {
        return fromPlacements;
      }
      if (Array.isArray(values.assetUrl)) {
        return values.assetUrl.filter(Boolean) as string[];
      }
      return values.assetUrl ? [values.assetUrl as string] : [];
    }
    default:
      return values.placementAssets?.map(item => item.assetUrl ?? '').filter(Boolean) || [];
  }
};

export type CreativeImageData = { url: string; aspectRatio?: string };

export const getImageDataByAdType = (
  adType: string | undefined,
  values: UnifiedCreativeFormInput,
): CreativeImageData[] => {
  switch (adType) {
    case 'NATIVE':
      return (
        values.nativeCards
          ?.filter(item => Boolean(item.assetUrl))
          .map(item => ({ url: item.assetUrl as string, aspectRatio: (item as any).aspectRatio || undefined })) || []
      );
    case 'PRODUCT':
      return values.productCard?.assetUrl ? [{ url: values.productCard.assetUrl }] : [];
    case 'VIDEO':
    case 'CTV':
    case 'AUDIO': {
      const fromPlacements =
        values.placementAssets
          ?.filter(item => Boolean(item.assetUrl?.trim()))
          .map(item => ({ url: item.assetUrl ?? '', aspectRatio: (item as any).aspectRatio || undefined })) || [];
      if (fromPlacements.length > 0) return fromPlacements;
      const fallbackAspectRatio = (values as any).videoCard?.aspectRatio || undefined;
      if (Array.isArray(values.assetUrl))
        return values.assetUrl.filter(Boolean).map(u => ({ url: u as string, aspectRatio: fallbackAspectRatio }));
      return values.assetUrl ? [{ url: values.assetUrl as string, aspectRatio: fallbackAspectRatio }] : [];
    }
    default:
      return (
        values.placementAssets
          ?.filter(item => Boolean(item.assetUrl))
          .map(item => ({ url: item.assetUrl ?? '', aspectRatio: (item as any).aspectRatio || undefined })) || []
      );
  }
};

export const getPlacementNames = (adItem: UnifiedAdItem): string[] => {
  return adItem?.inventory?.placements?.map((item: any) => item.name ?? '').filter((name: string) => name !== '') || [];
};

export const isAdType = (adType: string | undefined, ...types: AdItemType[]): boolean => {
  if (!adType) return false;
  return types.includes(adType as AdItemType);
};
