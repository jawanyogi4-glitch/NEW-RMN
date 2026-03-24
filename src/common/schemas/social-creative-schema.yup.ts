import * as yup from 'yup';
import { AdItemType } from 'types';

const urlWithOptionalProtocol = (message: string) => {
  return yup
    .string()
    .test('url-with-optional-protocol', message, function (value) {
      if (!value || value.trim() === '') return true;

      const urlPattern = /^(https?:\/\/)?([\da-z\.-]+)\.([a-z\.]{2,6})([\/\w \.-]*)*\/?$/i;
      return urlPattern.test(value);
    })
    .transform(function (value) {
      if (!value || value.trim() === '') return value;

      if (!value.match(/^https?:\/\//)) {
        return `https://${value}`;
      }

      return value;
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
  PRIMARY_TEXT: 'The Primary Text for creative is required',
  DESTINATION_URL: 'Destination URL is required',
  CALL_TO_ACTION: 'Call to action is required',
  DISPLAY_ORDER: 'Display order must be a valid number',
  IMAGE_URL: 'Image URL is required',
  CAROUSEL_CARDS: 'At least one carousel card is required',
  ASSET_URL: 'Asset URL is required',
  MEDIA_URL: 'Media file is required',
  CLICK_URL: 'Click URL is required',
  TRACKING_URL: 'Tracking URL is required',
  SIZE: 'Please select at least one creative size',

  // Native card specific
  TEMPLATE_ID: 'Template ID is required',
  TEMPLATE_NAME: 'Template name is required',

  // Product card specific
  PRODUCT_ID: 'Product ID is required',
  PRODUCT_NAME: 'Product name is required',
  PRICE: 'Price is required and must be a positive number',
  REVIEWS: 'Reviews must be an array',
  PLACEMENT_ASSETS: 'At least one placement asset is required',
};

type AdType = 'VIDEO' | 'NATIVE' | 'PRODUCT' | 'DISPLAY' | 'CAROUSEL';

const baseCreativeSchema = {
  name: yup.string().required(ERROR_MESSAGES.NAME),
  size: yup.array().when('adType', {
    is: (val: AdType) => val !== AdItemType.Display && val !== 'NATIVE',
    then: schema => schema.of(yup.string()).min(1, ERROR_MESSAGES.SIZE).required(ERROR_MESSAGES.SIZE),
    otherwise: schema => schema.of(yup.string()).notRequired().nullable(),
  }),
  conversionEventType: yup.string().optional(),
  coppaAllowed: yup.boolean(),
};

const videoDisplaySchema = {
  headline: yup.string().required(ERROR_MESSAGES.HEADING),
  description: yup.string().required(ERROR_MESSAGES.DESCRIPTION.REQUIRED),
  assetUrl: yup.mixed().when('adType', {
    is: (val: AdType) => val !== AdItemType.Display,
    then: () => yup.string().url('Please enter a valid asset URL').required(ERROR_MESSAGES.MEDIA_URL),
    otherwise: () => yup.mixed().strip(),
  }),
  callToAction: yup.string().required(ERROR_MESSAGES.CALL_TO_ACTION),
  clickUrl: yup.string().url('Please enter a valid click URL').notRequired(),
  trackingUrl: yup.string().url('Please enter a valid tracking URL').optional(),
  destinationUrl: urlWithOptionalProtocol('Please enter a valid destination URL').required(
    ERROR_MESSAGES.DESTINATION_URL,
  ),
};

// DISPLAY-specific placement assets schema
const displayPlacementAssetsSchema = {
  placementAsset: yup
    .array()
    .of(
      yup
        .object()
        .shape({
          placement_id: yup.string().required('Placement ID is required'),
          asset_url: yup.string().url('Please enter a valid asset URL').required(ERROR_MESSAGES.ASSET_URL),
          aspect_ratio: yup.string().optional(),
          dimensions: yup.string().optional(),
        })
        .required('Placement asset is required'),
    )
    .when(['adType', 'placementAssets'], {
      is: (adType: AdType, modern: unknown[]) =>
        adType === 'DISPLAY' && (!Array.isArray(modern) || modern.length === 0),
      then: schema => schema.min(1, ERROR_MESSAGES.PLACEMENT_ASSETS).required(ERROR_MESSAGES.PLACEMENT_ASSETS),
      otherwise: schema => schema.strip(),
    }),
};

const nativeCreativeSchema = {
  nativeCards: yup
    .array()
    .of(
      yup
        .object()
        .shape({
          // templateId: yup.string().required(ERROR_MESSAGES.TEMPLATE_ID),
          templateName: yup.string().nullable(),
          metadata: yup.object().optional(),
        })
        .required('Native card configuration is required'),
    )
    .when('placementAssets', {
      is: (placementAssets: unknown[]) => !Array.isArray(placementAssets) || placementAssets.length === 0,
      then: schema =>
        schema
          .min(1, ERROR_MESSAGES.CAROUSEL_CARDS)
          .max(11, 'Maximum 11 carousel cards allowed')
          .required(ERROR_MESSAGES.CAROUSEL_CARDS),
      otherwise: schema => schema.optional(),
    }),
};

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

const carouselCreativeSchema = {
  carouselCards: yup
    .array()
    .of(
      yup.object().shape({
        headline: yup.string().required(ERROR_MESSAGES.HEADING),
        description: yup.string().required(ERROR_MESSAGES.DESCRIPTION.REQUIRED),
        callToAction: yup.string().required(ERROR_MESSAGES.CALL_TO_ACTION),
        assetUrl: yup.string().url('Please enter a valid asset URL').required(ERROR_MESSAGES.ASSET_URL),
        destinationUrl: urlWithOptionalProtocol('Please enter a valid destination URL').required(
          ERROR_MESSAGES.DESTINATION_URL,
        ),
        clickUrl: yup.string().url('Please enter a valid click URL').optional(),
        displayOrder: yup
          .number()
          .integer()
          .min(0, 'Display order must be 0 or greater')
          .required(ERROR_MESSAGES.DISPLAY_ORDER),
      }),
    )
    .min(1, ERROR_MESSAGES.CAROUSEL_CARDS)
    .max(11, 'Maximum 11 carousel cards allowed')
    .required(ERROR_MESSAGES.CAROUSEL_CARDS),
};

export const unifiedCreativeSchema = yup.object({
  ...baseCreativeSchema,
  // VIDEO & DISPLAY
  ...Object.fromEntries(
    Object.entries(videoDisplaySchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: (val: AdType) => ['VIDEO', 'DISPLAY'].includes(val),
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  // DISPLAY - placementAssets
  ...Object.fromEntries(
    Object.entries(displayPlacementAssetsSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: 'DISPLAY',
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  // NATIVE
  ...Object.fromEntries(
    Object.entries(nativeCreativeSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: 'NATIVE',
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  // PRODUCT
  ...Object.fromEntries(
    Object.entries(productCreativeSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: 'PRODUCT',
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),

  // CAROUSEL
  ...Object.fromEntries(
    Object.entries(carouselCreativeSchema).map(([key, field]) => [
      key,
      yup.mixed().when('adType', {
        is: 'CAROUSEL',
        then: () => field,
        otherwise: () => yup.mixed().strip(),
      }),
    ]),
  ),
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
    .min(1, ERROR_MESSAGES.CAROUSEL_CARDS)
    .required(ERROR_MESSAGES.CAROUSEL_CARDS),
});
