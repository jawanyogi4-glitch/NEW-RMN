/* eslint-disable max-len */
import * as yup from 'yup';
import { OffsiteTemplateCardVariableType, VideoSourceType } from 'types';
import { isUnifiedVideoLikeAdType } from '@/modules/social-campaign-forms/helpers/constants';
import { isUnifiedPlacementRowChecked } from '@/modules/social-campaign-forms/creative/components/unified-creative-form/common/unified-creative-placement-selection/unified-creative-placement-selection.helper';
import {
  resolveConstraintValueForInput,
  validateImageUrlAgainstConstraints,
} from '@/modules/creatives/submodules/template/helper/native-template-validation.helper';
import { normalizeCardVariableType } from '@/modules/social-campaign-forms/creative/utils/native-cards-template.util';
import type { UnifiedPlacementAssetFormRow } from '@/modules/social-campaign-forms/helpers/creative-form-type';
import { nativePayloadPlacementRowQualifies } from '@/modules/social-campaign-forms/helpers/native-payload-placement-qualifies.util';

/** DISPLAY: checked placements must have an image (Yup + submit guard). */
export const DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE_MESSAGE =
  'Every selected placement must have an image. Add a creative for the placements listed above.';

/** VIDEO (file source): checked placements must have a video URL. */
export const DISPLAY_CHECKED_PLACEMENT_NEEDS_VIDEO_MESSAGE =
  'Every selected placement must have a video. Add a creative for the placements listed above.';

/** AUDIO: checked placements must have an audio URL. */
export const DISPLAY_CHECKED_PLACEMENT_NEEDS_AUDIO_MESSAGE =
  'Every selected placement must have an audio file. Add audio for the placements listed above.';

const HTTP_OR_HTTPS_URL_REGEX =
  /^(https?:\/\/)([a-zA-Z0-9]([a-zA-Z0-9\-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}(:\d{1,5})?(\/[^\s]*)?(\?[^\s#]*)?(#[^\s]*)?$/;

/** Reject dangerous schemes; validate http(s) URLs with the shared landing-page pattern. */
export function isAllowedHttpOrHttpsUrl(trimmed: string): boolean {
  if (!trimmed) return false;
  if (/\s/.test(trimmed)) return false;
  if (/^(javascript|data|vbscript|file|blob):/i.test(trimmed)) return false;
  const href = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const normalized = href.replace(/^https?:\/\//i, match => match.toLowerCase());
  return HTTP_OR_HTTPS_URL_REGEX.test(normalized);
}

const VIDEO_DISPLAY_AD_TYPES = ['VIDEO', 'CTV', 'DISPLAY', 'NATIVE', 'AUDIO'] as const;

function normalizeCreativeAdType(adType?: string | null): string {
  return String(adType ?? '')
    .trim()
    .toUpperCase();
}

function isCreativeAdType(adType?: string | null, ...types: string[]): boolean {
  const normalized = normalizeCreativeAdType(adType);
  return types.some(type => type === normalized);
}

function isVideoDisplayCreativeAdType(adType?: string | null): boolean {
  return isCreativeAdType(adType, ...VIDEO_DISPLAY_AD_TYPES);
}

const NATIVE_CARD_URL_PLACEHOLDER_KEYS = new Set([
  'destinationurl',
  'destination_url',
  'landingpageurl',
  'landing_page_url',
  'landingpage',
  'landing_page',
  'clickurl',
  'click_url',
  'globalurl',
  'clickthroughurl',
]);

function normalizeNativeCardVariableKey(key: string): string {
  return key
    .trim()
    .toLowerCase()
    .replace(/[\s_-]+/g, '');
}

/** Detect URL native card variables when API omits explicit `type`. */
function isNativeCardVariableUrlLike(params: {
  type?: string | null;
  name?: string | null;
  displayName?: string | null;
}): boolean {
  if (normalizeCardVariableType(params.type) === OffsiteTemplateCardVariableType.Url) {
    return true;
  }
  const candidates = [params.name, params.displayName].filter(
    (value): value is string => typeof value === 'string' && value.trim() !== '',
  );
  for (const candidate of candidates) {
    if (NATIVE_CARD_URL_PLACEHOLDER_KEYS.has(normalizeNativeCardVariableKey(candidate))) return true;
    if (/destination\s*url|landing\s*page\s*url|click\s*(through\s*)?url/i.test(candidate)) return true;
  }
  return false;
}

const optionalUrlField = (message: string) =>
  yup
    .string()
    .transform(val => (typeof val === 'string' && val.trim() === '' ? undefined : val))
    .optional()
    .url(message);

const urlWithOptionalProtocol = (message: string) => {
  return yup
    .string()
    .test('url-with-optional-protocol', message, function (value) {
      if (!value || value.trim() === '') return true;
      return isAllowedHttpOrHttpsUrl(value.trim());
    })
    .transform(function (value) {
      if (!value || value.trim() === '') return value;
      const t = value.trim();
      if (/^https?:\/\//i.test(t)) return t;
      if (!isAllowedHttpOrHttpsUrl(t)) return value;
      return `https://${t}`;
    });
};

const ERROR_MESSAGES = {
  NAME: 'Please enter name for creative',
  AD_TYPE: 'Please select a Ad Type for creative',
  CONTENT: 'Media is missing for Creative',
  CREATIVE_URL: 'Media is missing for Creative',
  CTA_NAME: 'Please select ad size',
  PRODUCT_SELECTION: {
    MIN: 'Please select at least 1 product item',
    REQUIRED: 'Product selection is required',
  },
  DURATION: {
    TYPE: 'Please enter duration in seconds only',
    REQUIRED: 'Please enter duration',
  },
  DESCRIPTION: {
    REQUIRED: 'Description is required',
  },
  AD_SIZE: 'Please select ad size',
  SKIP_TIME: 'Please enter time in mm:ss format',
  COMPANION_AD: {
    REQUIRED: 'Please select companion Ad',
  },
  HEADING: 'The Heading for creative is required',
  BODY_TEXT: 'Body text is required',
  PRIMARY_TEXT: 'The Primary Text for creative is required',
  DESTINATION_URL: 'Destination URL is required',
  CALL_TO_ACTION: 'Call to action is required',
  DISPLAY_ORDER: 'Display order must be a valid number',
  IMAGE_URL: 'Image URL is required',
  NATIVE_CARDS_WHEN_NO_PLACEMENTS: 'At least one native card is required when no placement assets are set',
  OFFSITE_CREATIVE_CARDS: 'At least one creative card is required',
  ASSET_URL: 'Asset URL is required',
  MEDIA_URL: 'Media file is required',
  CLICK_URL: 'Click URL is required',
  TRACKING_URL: 'Tracking URL is required',

  // Native card specific
  TEMPLATE: 'Please select a template',
  TEMPLATE_ID: 'Template ID is required',
  TEMPLATE_NAME: 'Template name is required',

  // Product card specific
  PRODUCT_ID: 'Product ID is required',
  PRODUCT_NAME: 'Product name is required',
  PRICE: 'Price is required and must be a positive number',
  REVIEWS: 'Reviews must be an array',
  PLACEMENT_ASSETS: 'At least one placement asset is required',
  DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE: DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE_MESSAGE,
};

type AdType = 'VIDEO' | 'CTV' | 'NATIVE' | 'PRODUCT' | 'DISPLAY' | 'AUDIO';

const baseCreativeSchema = {
  name: yup.string().required(ERROR_MESSAGES.NAME),
  conversionEventType: yup.string().optional(),
};

const videoDisplaySchema = {
  headline: yup.string().required(ERROR_MESSAGES.HEADING),
  description: yup.string().when('adType', {
    is: (adType: string | undefined) => isUnifiedVideoLikeAdType(adType),
    then: schema => schema.max(2000, 'Description must be at most 2000 characters').optional(),
    otherwise: schema => schema.optional(),
  }),
  callToAction: yup
    .string()
    .max(100, 'CTA button name must be at most 100 characters')
    .required(ERROR_MESSAGES.CALL_TO_ACTION),
  clickUrl: optionalUrlField('Please enter a valid click URL'),
  trackingUrl: optionalUrlField('Please enter a valid tracking URL'),
  destinationUrl: urlWithOptionalProtocol('Please enter a valid destination URL').required(
    ERROR_MESSAGES.DESTINATION_URL,
  ),
};

const displayDescriptionSchema = {
  body: yup.string().max(125, 'Body text must be at most 125 characters').required(ERROR_MESSAGES.BODY_TEXT),
};

const isVideoFileSourceType = (v?: string | null) => !v || v === VideoSourceType.Video || v === 'VIDEO';

const displayAndVideoPlacementAssetsSchema = {
  placementAssets: yup
    .array()
    .of(
      yup.object({
        placementId: yup.string().required('Placement ID is required'),
        assetUrl: yup.string().optional(),
        aspectRatio: yup.string().optional(),
        isPlacementChecked: yup.boolean().optional(),
      }),
    )
    .when('adType', {
      is: (val: AdType) => isVideoDisplayCreativeAdType(val),
      then: schema =>
        schema
          .test(
            'checked-placements-have-valid-assets',
            ERROR_MESSAGES.DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE,
            function (placementAssets) {
              if (!Array.isArray(placementAssets)) return true;
              const parent = this.parent as {
                adType?: AdType;
                videoCard?: { videoSourceType?: string };
                nativeAuthoringMode?: string;
              };
              if (
                isUnifiedVideoLikeAdType(parent.adType) &&
                !isVideoFileSourceType(parent.videoCard?.videoSourceType)
              ) {
                return true;
              }
              // NATIVE cards (templates) authoring mode carries imagery/copy under
              // `nativeCardsConfig.cardsByKey` and serializes it to `nativeCards[]` at submit time.
              // The per-placement `assetUrl` is intentionally empty in this flow, so we skip the
              // legacy per-placement image requirement.
              if (normalizeCreativeAdType(parent.adType) === 'NATIVE' && parent.nativeAuthoringMode === 'templates') {
                return true;
              }
              const failMessage = isUnifiedVideoLikeAdType(parent.adType)
                ? DISPLAY_CHECKED_PLACEMENT_NEEDS_VIDEO_MESSAGE
                : normalizeCreativeAdType(parent.adType) === 'AUDIO'
                ? DISPLAY_CHECKED_PLACEMENT_NEEDS_AUDIO_MESSAGE
                : ERROR_MESSAGES.DISPLAY_CHECKED_PLACEMENT_NEEDS_IMAGE;
              for (const row of placementAssets) {
                const r = row as UnifiedPlacementAssetFormRow;
                if (!isUnifiedPlacementRowChecked(r)) continue;
                const url = typeof r?.assetUrl === 'string' ? r.assetUrl.trim() : '';
                if (!url) {
                  return this.createError({ message: failMessage });
                }
                const assetType = (r as { assetType?: string }).assetType;
                if (assetType === 'THIRD_PARTY_TAG' || assetType === 'HTML_CODE' || assetType === 'HTML_ZIP') continue;
                const normalized = /^https?:\/\//i.test(url) ? url : `https://${url}`;
                if (!isAllowedHttpOrHttpsUrl(normalized)) {
                  return this.createError({
                    message: 'Please enter a valid asset URL for each selected placement.',
                  });
                }
              }
              return true;
            },
          )
          .test('at-least-one-placement-has-media', ERROR_MESSAGES.PLACEMENT_ASSETS, function (placementAssets) {
            const rows = Array.isArray(placementAssets) ? placementAssets : [];
            const parent = this.parent as {
              adType?: AdType;
              videoCard?: { videoSourceType?: string };
              nativeAuthoringMode?: string;
            };

            if (isUnifiedVideoLikeAdType(parent.adType) && !isVideoFileSourceType(parent.videoCard?.videoSourceType)) {
              return true;
            }

            const hasUrl = (item: unknown) =>
              !!(item as { assetUrl?: string })?.assetUrl &&
              String((item as { assetUrl?: string }).assetUrl).trim().length > 0;

            const parentAdType = normalizeCreativeAdType(parent.adType);
            if (parentAdType === 'DISPLAY' || parentAdType === 'AUDIO') {
              if (rows.some(hasUrl)) return true;
              return this.createError({
                message:
                  parentAdType === 'AUDIO'
                    ? 'Please add audio to at least one placement'
                    : 'Please add an image to at least one placement',
              });
            }

            if (parentAdType === 'VIDEO' || parentAdType === 'CTV') {
              if (rows.some(hasUrl)) return true;
              return this.createError({ message: 'Please add a video to at least one placement' });
            }

            if (parentAdType === 'NATIVE') {
              // Cards (templates) mode: the asset/copy is on the cards, not per-placement —
              // a single checked placement is sufficient to consider the form complete.
              if (parent.nativeAuthoringMode === 'templates') {
                if (rows.some(r => isUnifiedPlacementRowChecked(r as UnifiedPlacementAssetFormRow))) return true;
                return this.createError({ message: 'Please select at least one placement' });
              }
              if (rows.some(row => nativePayloadPlacementRowQualifies(row))) return true;
              return this.createError({ message: 'Please add an image to at least one placement' });
            }

            return true;
          }),
      otherwise: schema => schema.strip(),
    }),
};

/** Thumbnail required for file-based VIDEO and CTV; captions required for CTV only. */
const buildVideoCardFormSchema = (requireCaptionsWhenFileSource: boolean) =>
  yup.object({
    videoSourceType: yup.string().optional(),
    aspectRatio: yup.string().when('videoSourceType', {
      is: (v: string | undefined) => isVideoFileSourceType(v),
      then: schema => schema.required('Aspect ratio is required'),
      otherwise: schema => schema.optional(),
    }),
    duration: yup
      .number()
      .transform((val, orig) => (orig === '' || orig === null || orig === undefined ? undefined : val))
      .when('videoSourceType', {
        is: (v: string | undefined) => isVideoFileSourceType(v),
        then: schema => schema.typeError('Enter duration in seconds').required(ERROR_MESSAGES.DURATION.REQUIRED).min(0),
        otherwise: schema => schema.strip(),
      }),
    captionsUrl: yup.string().when('videoSourceType', {
      is: (v: string | undefined) => isVideoFileSourceType(v),
      then: schema =>
        requireCaptionsWhenFileSource
          ? schema.url('Enter a valid captions URL').required('Closed captions URL is required')
          : schema
              .transform(val => (typeof val === 'string' && val.trim() === '' ? undefined : val))
              .optional()
              .url('Enter a valid captions URL'),
      otherwise: schema => schema.optional(),
    }),
    thumbnailUrl: yup.string().when('videoSourceType', {
      is: (v: string | undefined) => isVideoFileSourceType(v),
      then: schema => schema.url('Enter a valid thumbnail URL').required('Thumbnail URL is required'),
      otherwise: schema => schema.optional(),
    }),
    companionUrl: yup.string().url('Enter a valid URL').optional().nullable(),
    skippable: yup.boolean().optional(),
    soundOffReady: yup.boolean().optional(),
    socialEligible: yup.boolean().optional(),
    vastVersion: yup.number().optional().nullable(),
  });

const videoCardFormSchemaPlainVideo = buildVideoCardFormSchema(false);
const videoCardFormSchemaCtv = buildVideoCardFormSchema(true);

const nativeCreativeSchema = {
  nativeCards: yup
    .array()
    .of(
      yup
        .object()
        .shape({
          // templateId: yup.string().required(ERROR_MESSAGES.TEMPLATE_ID),
          templateName: yup.string().nullable(),
          // API / persisted creatives may send `metadata: null`; optional() alone only allows undefined.
          metadata: yup.object().nullable().optional(),
        })
        .required('Native card configuration is required'),
    )
    .when('placementAssets', {
      is: (placementAssets: unknown[]) => !Array.isArray(placementAssets) || placementAssets.length === 0,
      then: schema =>
        schema
          .min(1, ERROR_MESSAGES.NATIVE_CARDS_WHEN_NO_PLACEMENTS)
          .max(11, 'Maximum 11 native cards allowed')
          .required(ERROR_MESSAGES.NATIVE_CARDS_WHEN_NO_PLACEMENTS),
      otherwise: schema => schema.optional(),
    }),
};

/** One template variable row under `nativeCardsConfig.cardsByKey.<tab>.variables[]` (templates mode). */
const nativeCardConfigVariableSchema = yup.object({
  name: yup.string().optional(),
  displayName: yup.string().optional(),
  type: yup.string().nullable().optional(),
  isRequired: yup.boolean().nullable().optional(),
  constraintValues: yup.mixed().optional(),
  value: yup
    .string()
    .optional()
    .test('native-card-variable-value', '', async function (str) {
      const s = typeof str === 'string' ? str : str == null ? '' : String(str);
      const parent = this.parent as {
        name?: string;
        displayName?: string;
        isRequired?: boolean | null;
        constraintValues?: Record<string, number | string>;
        type?: string | null;
      };
      const label = String(parent.displayName || parent.name || 'This field').trim() || 'This field';

      if (parent.isRequired === true && s.trim() === '') {
        return this.createError({ message: `${label} is required` });
      }

      const isUrlVariable = isNativeCardVariableUrlLike({
        type: parent.type,
        name: parent.name,
        displayName: parent.displayName,
      });
      if (isUrlVariable && s.trim() !== '') {
        const trimmed = s.trim();
        const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
        if (!isAllowedHttpOrHttpsUrl(normalized)) {
          return this.createError({ message: 'Please enter a valid URL' });
        }
      }

      const rawMax = resolveConstraintValueForInput(parent.constraintValues, 'maxLength');
      if (rawMax != null && rawMax !== '') {
        const maxLen = typeof rawMax === 'number' ? rawMax : Number(String(rawMax).trim());
        if (Number.isFinite(maxLen) && s.length > Math.floor(maxLen)) {
          return this.createError({ message: `${label} must be at most ${Math.floor(maxLen)} characters` });
        }
      }

      const variableType = normalizeCardVariableType(parent.type);
      if (variableType === OffsiteTemplateCardVariableType.Image && s.trim() !== '') {
        const imageErr = await validateImageUrlAgainstConstraints(s.trim(), parent.constraintValues, label);
        if (imageErr) {
          return this.createError({ message: imageErr });
        }
      }

      return true;
    }),
});

/** Native "Templates" mode: per-variable errors under `nativeCardsConfig.cardsByKey.<tab>.variables[i].value`. */
const nativeCardsTemplatesConstraintsSchema = yup
  .object({
    templateId: yup.string().trim().required(ERROR_MESSAGES.TEMPLATE),
    cardsByKey: yup.lazy((value: unknown) => {
      if (value == null || typeof value !== 'object' || Array.isArray(value)) {
        return yup.mixed().optional();
      }
      const record = value as Record<string, unknown>;
      const shape: Record<string, yup.AnySchema> = {};
      for (const tabKey of Object.keys(record)) {
        shape[tabKey] = yup.object({
          templateType: yup.string().optional(),
          variables: yup.array().of(nativeCardConfigVariableSchema).optional(),
        });
      }
      return yup.object(shape);
    }),
  })
  .optional();

const productCreativeSchema = {
  productCard: yup
    .object()
    .shape({
      id: yup.string().required(ERROR_MESSAGES.PRODUCT_ID),
      name: yup.string().required(ERROR_MESSAGES.PRODUCT_NAME),
      assetUrl: yup.string().url('Please enter a valid asset URL').required(ERROR_MESSAGES.ASSET_URL),
      description: yup.string().required(ERROR_MESSAGES.DESCRIPTION.REQUIRED),
      price: yup.string().required(ERROR_MESSAGES.PRICE),
      reviews: yup.array().of(yup.string()).optional(),
    })
    .required('Product card configuration is required'),
};

export const unifiedCreativeSchema = yup.object({
  ...baseCreativeSchema,
  // VIDEO & DISPLAY
  ...Object.fromEntries(
    Object.entries(videoDisplaySchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: (val: AdType) => isVideoDisplayCreativeAdType(val),
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  // Body: required (max 125) for display, video, ctv, native, product, and audio
  ...Object.fromEntries(
    Object.entries(displayDescriptionSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: (val: AdType) => isVideoDisplayCreativeAdType(val),
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),
  ...Object.fromEntries(
    Object.entries(displayAndVideoPlacementAssetsSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: (val: AdType) => isVideoDisplayCreativeAdType(val),
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  assetUrl: yup.mixed().when(['adType', 'videoCard'], {
    is: (adType: AdType, vc: unknown) =>
      isUnifiedVideoLikeAdType(adType) &&
      vc &&
      typeof vc === 'object' &&
      (vc as { videoSourceType?: string }).videoSourceType === VideoSourceType.VastTag,
    then: () => urlWithOptionalProtocol('Please enter a valid VAST tag URL').required('VAST tag URL is required'),
    otherwise: () =>
      yup.mixed().when('adType', {
        is: (val: AdType) => isCreativeAdType(val, 'VIDEO', 'CTV', 'DISPLAY'),
        then: () => yup.mixed().strip(),
        otherwise: () =>
          yup.mixed().when('adType', {
            is: (val: AdType) => isCreativeAdType(val, 'AUDIO'),
            then: () =>
              yup
                .string()
                .trim()
                .required(ERROR_MESSAGES.MEDIA_URL)
                .test('audio-main-url', 'Please enter a valid audio URL', function (value) {
                  if (!value || value.trim() === '') return false;
                  const t = value.trim();
                  const normalized = /^https?:\/\//i.test(t) ? t : `https://${t}`;
                  return isAllowedHttpOrHttpsUrl(normalized);
                }),
            otherwise: () => yup.mixed().optional(),
          }),
      }),
  }),

  videoCard: yup.mixed().when('adType', {
    is: (val: AdType) => isCreativeAdType(val, 'CTV'),
    then: () => videoCardFormSchemaCtv,
    otherwise: () =>
      yup.mixed().when('adType', {
        is: (val: AdType) => isCreativeAdType(val, 'VIDEO'),
        then: () => videoCardFormSchemaPlainVideo,
        otherwise: () => yup.mixed().strip(),
      }),
  }),

  audioCard: yup.mixed().when('adType', {
    is: (val: AdType) => isCreativeAdType(val, 'AUDIO'),
    then: () =>
      yup.object({
        companionUrl: yup
          .string()
          .transform(val => (typeof val === 'string' && val.trim() === '' ? undefined : val))
          .optional()
          .url('Enter a valid companion image URL'),
        script: yup.string().optional(),
        duration: yup
          .number()
          .transform((val, orig) => (orig === '' || orig === null || orig === undefined ? undefined : val))
          .typeError('Enter duration in seconds')
          .required(ERROR_MESSAGES.DURATION.REQUIRED)
          .min(0),
        clickUrl: urlWithOptionalProtocol('Please enter a valid click URL').required(ERROR_MESSAGES.CLICK_URL),
      }),
    otherwise: () => yup.mixed().strip(),
  }),

  // NATIVE
  ...Object.fromEntries(
    Object.entries(nativeCreativeSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: (val: AdType) => isCreativeAdType(val, 'NATIVE'),
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  nativeCardsConfig: yup.mixed().when(['adType', 'nativeAuthoringMode'], {
    is: (adType: string, mode: string | undefined) => isCreativeAdType(adType, 'NATIVE') && mode !== 'upload',
    then: () => nativeCardsTemplatesConstraintsSchema,
    otherwise: () => yup.mixed().optional(),
  }),

  // PRODUCT
  ...Object.fromEntries(
    Object.entries(productCreativeSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: (val: AdType) => isCreativeAdType(val, 'PRODUCT'),
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  size: yup.mixed().when(['adType', 'displayCreativeMode'], {
    is: (adType: AdType, mode: string | undefined) =>
      isCreativeAdType(adType, 'DISPLAY') && (mode === 'html5' || mode === 'third-party'),
    then: () =>
      yup
        .array()
        .of(yup.string())
        .min(1, 'Ad Size is required for HTML5 and 3rd party creatives')
        .required('Ad Size is required for HTML5 and 3rd party creatives'),
    otherwise: () => yup.mixed().optional(),
  }),

  thirdPartyTagError: yup.mixed().when(['adType', 'displayCreativeMode'], {
    is: (adType: AdType, mode: string | undefined) =>
      isCreativeAdType(adType, 'DISPLAY') && mode === 'third-party',
    then: () =>
      yup
        .string()
        .nullable()
        .test('no-tag-error', '', function (value) {
          if (value) return this.createError({ message: value as string });
          return true;
        }),
    otherwise: () => yup.mixed().nullable().optional(),
  }),

  impressionTrackingUrls: yup
    .array()
    .of(urlWithOptionalProtocol('Please enter a valid Impression Tracking Tag URL'))
    .optional(),
});

export const offsiteCreativeSchema = yup.object().shape({
  name: yup.string().required(ERROR_MESSAGES.NAME),
  type: yup.string().required(ERROR_MESSAGES.AD_TYPE),
  callToAction: yup.string().required(ERROR_MESSAGES.CALL_TO_ACTION),
  destinationUrl: urlWithOptionalProtocol('Please enter a valid URL').required(ERROR_MESSAGES.DESTINATION_URL),
  carouselCards: yup
    .array()
    .of(
      yup.object().shape({
        callToAction: yup.string().required(ERROR_MESSAGES.CALL_TO_ACTION),
        description: yup.string().required(ERROR_MESSAGES.DESCRIPTION.REQUIRED),
        destinationUrl: urlWithOptionalProtocol('Please enter a valid URL').required(ERROR_MESSAGES.DESTINATION_URL),
        displayOrder: yup
          .number()
          .integer()
          .min(0, 'Display order must be 0 or greater')
          .required(ERROR_MESSAGES.DISPLAY_ORDER),
        headline: yup.string().required(ERROR_MESSAGES.HEADING),
        imageUrl: yup.string().url('Please enter a valid image URL').required(ERROR_MESSAGES.IMAGE_URL),
        primaryText: yup.string().required(ERROR_MESSAGES.PRIMARY_TEXT),
      }),
    )
    .min(1, ERROR_MESSAGES.OFFSITE_CREATIVE_CARDS)
    .required(ERROR_MESSAGES.OFFSITE_CREATIVE_CARDS),
});
