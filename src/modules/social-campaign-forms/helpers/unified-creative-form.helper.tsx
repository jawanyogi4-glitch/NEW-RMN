import {
  AdItemType,
  CallToAction,
  Maybe,
  UnifiedAdItem,
  UnifiedCampaign,
  UnifiedCreative,
  UnifiedCreativeInput,
} from 'types';
import logger from '@/common/logger';
import {
  UnifiedCreativeFormInput,
  UnifiedCarouselCardInput,
  UnifiedNativeCardInput,
  UnifiedProductCardInput,
} from './creative-form-type';

export interface CreativeFieldConfig {
  showHeadline: boolean;
  showDescription: boolean;
  showCallToAction: boolean;
  showClickUrl: boolean;
  showTrackingUrl: boolean;
  showDestinationUrl: boolean;
  showAssetUrl: boolean;
  showCarouselCards: boolean;
  showNativeCard: boolean;
  showProductCard: boolean;
  showPrice: boolean;
  showReviews: boolean;
  showTemplateFields: boolean;
  showConversionEventType: boolean;
  cardTitle: string;
  mediaType: 'image' | 'video';
}

type AdType = 'VIDEO' | 'NATIVE' | 'PRODUCT' | 'DISPLAY' | 'CAROUSEL';

export type BaseCreativePayload = {
  adItemId?: string;
  adType?: string;
  name?: string;
  size?: string[];
  conversionEventType?: string;
  coppaAllowed?: boolean;
};

type PayloadTransformer = (values: UnifiedCreativeFormInput, basePayload: BaseCreativePayload) => UnifiedCreativeInput;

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
      showCarouselCards: false,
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
      callToAction: CallToAction.LearnMore,
      clickUrl: '',
      trackingUrl: '',
      destinationUrl: '',
      assetUrl: '',
      conversionEventType: 'Purchase',
    },
    payloadTransformer: (values, base) => ({
      ...base,
      assetUrl: Array.isArray(values.assetUrl) ? values.assetUrl[0] || '' : values.assetUrl || '',
      headline: values.headline || '',
      description: values.description || '',
      clickUrl: values.clickUrl || '',
      trackingUrl: values.trackingUrl || '',
      destinationUrl: values.destinationUrl || '',
      callToAction: values.callToAction || '',
      conversionEventType: values.conversionEventType || '',
    }),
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
      showCarouselCards: false,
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
          metadata: {} as JSON,
        },
      ],
      conversionEventType: 'Purchase',
    },
    payloadTransformer: (values, base) => {
      // Check if this is Carter DSP template flow
      const isCarterDspFlow =
        values.placementAssets &&
        Array.isArray(values.placementAssets) &&
        values.placementAssets.length > 0 &&
        values.placementAssets.some((asset: any) => asset.templateVariables);

      // Carter DSP flow: Transform placementAssets to nativeCards
      if (isCarterDspFlow && values.placementAssets) {
        const nativeCards = values.placementAssets
          .filter((asset: any) => asset.templateVariables)
          .map((asset: any) => ({
            placementId: asset.placementId || '',
            templateId: asset.templateId || '',
            nativeTemplateVariables: asset.templateVariables || {},
            iconWidth: asset.iconWidth || null,
            iconHeight: asset.iconHeight || null,
            logoWidth: asset.logoWidth || null,
            logoHeight: asset.logoHeight || null,
            mainImageWidth: asset.mainImageWidth || null,
            mainImageHeight: asset.mainImageHeight || null,
          }));

        return {
          ...base,
          callToAction: values.callToAction || '',
          nativeCards,
          conversionEventType: base.conversionEventType || values.conversionEventType || 'Purchase',
        };
      }

      // Traditional native cards flow
      return {
        ...base,
        callToAction: values.callToAction || '',
        nativeCards:
          values.nativeCards && values.nativeCards.length > 0
            ? values.nativeCards.map(item => ({
                templateId: item.templateId || '',
                templateName: item.templateName || '',
                assetUrl: item.assetUrl || '',
                headline: item.headline || '',
                description: item.description || '',
                metadata: item.metadata || {},
                nativeTemplateVariables: [],
                placementId: '',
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
      showCarouselCards: false,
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
      showCarouselCards: false,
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
      callToAction: CallToAction.LearnMore,
      clickUrl: '',
      trackingUrl: '',
      destinationUrl: '',
      assetUrl: '',
      conversionEventType: 'Purchase',
    },
    payloadTransformer: (values, base) => {
      const generatePlacementsArray = (values as any)?.generatePlacements;
      const hasGeneratePlacements = Array.isArray(generatePlacementsArray) && generatePlacementsArray.length > 0;

      const selectedPlacementIds = hasGeneratePlacements
        ? new Set(generatePlacementsArray.map(String))
        : new Set<string>();

      const placementAssets = Array.isArray((values as any)?.placementAsset)
        ? (
            (values as any).placementAsset as Array<{
              placement_id?: string | number;
              asset_url?: string;
              aspect_ratio?: string;
              dimensions?: string;
              templateId?: string;
              templateVariables?: Record<string, string>;
              creativeStudioTemplateId?: string;
            }>
          )
            .filter(item => {
              const hasAssetUrl = item?.asset_url && String(item.asset_url).trim().length > 0;
              if (!hasGeneratePlacements) {
                logger.debug(`  FALLBACK MODE - Including placement_id: ${item.placement_id} with asset_url`);
                return hasAssetUrl;
              }
              const placementId = String(item.placement_id ?? '');
              const hasPlacementId = selectedPlacementIds.has(placementId);

              return hasPlacementId && hasAssetUrl;
            })
            .map(item => {
              const baseAsset = {
                placementId: String(item.placement_id ?? ''),
                assetUrl: String(item.asset_url ?? ''),
                dimensions: item?.dimensions,
              };

              // Include template fields if they exist (template mode)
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
        : undefined;
      return {
        ...base,
        placementAssets,
        headline: values.headline || '',
        description: values.description || '',
        clickUrl: values.clickUrl || '',
        trackingUrl: values.trackingUrl || '',
        destinationUrl: values.destinationUrl || '',
        callToAction: values.callToAction || '',
        conversionEventType: values.conversionEventType || '',
      };
    },
  },

  CAROUSEL: {
    fieldConfig: {
      showHeadline: true,
      showDescription: true,
      showCallToAction: true,
      showClickUrl: false,
      showTrackingUrl: false,
      showDestinationUrl: true,
      showAssetUrl: false,
      showCarouselCards: true,
      showNativeCard: false,
      showProductCard: false,
      showPrice: false,
      showReviews: false,
      showTemplateFields: false,
      showConversionEventType: true,
      cardTitle: 'Carousel Creative',
      mediaType: 'image',
    },
    initialValues: {
      carouselCards: [
        {
          assetUrl: '',
          clickUrl: '',
          headline: '',
          description: '',
          callToAction: CallToAction.LearnMore,
          destinationUrl: '',
          displayOrder: 0,
          conversionEventType: 'Purchase',
        },
      ],
    },
    payloadTransformer: (values, base) => ({
      ...base,
      carouselCards:
        values.carouselCards && values.carouselCards.length > 0
          ? values.carouselCards.map((item: UnifiedCarouselCardInput) => ({
              assetUrl: item.assetUrl || '',
              clickUrl: item.clickUrl || '',
              headline: item.headline || '',
              description: item.description || '',
              callToAction: item.callToAction || '',
              destinationUrl: item.destinationUrl || '',
              displayOrder: item.displayOrder || undefined,
            }))
          : undefined,
    }),
  },
};

const DEFAULT_AD_TYPE: AdType = 'DISPLAY';

const getAdTypeConfig = (adType?: string) => {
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
  callToAction: CallToAction.LearnMore,
  carouselCards: [],
  clickUrl: '',
  conversionEventType: 'Purchase',
  description: '',
  destinationUrl: '',
  headline: '',
  nativeCards: [],
  productCard: undefined,
  size: [],
  trackingUrl: '',
  placementAsset: [],
  coppaAllowed: false,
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
    adType: formData.adType,
    conversionEventType: formData.conversionEventType || undefined,
    coppaAllowed: formData.coppaAllowed,
  };

  return adTypeConfig.payloadTransformer(formData, basePayload);
};

type TInitialValueConfigs = {
  campaign?: UnifiedCampaign;
  adItem?: UnifiedAdItem;
};

const mapCarouselCards = (carouselCards: any[]): UnifiedCarouselCardInput[] => {
  return carouselCards.map(item => ({
    assetUrl: item.assetUrl || item.imageUrl || '',
    clickUrl: item.clickUrl || item.primaryText || '',
    headline: item.headline || '',
    description: item.description || '',
    callToAction: item.callToAction || CallToAction.LearnMore,
    destinationUrl: item.destinationUrl || '',
    displayOrder: item.displayOrder || 0,
  }));
};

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
    // Detect Carter DSP flow: nativeCards with nativeTemplateVariables
    const isCarterDspEdit =
      prevData.nativeCards &&
      prevData.nativeCards.length > 0 &&
      prevData.nativeCards.some(card => {
        const cardData = card as any;
        return cardData?.nativeTemplateVariables && Object.keys(cardData.nativeTemplateVariables as object).length > 0;
      });

    // For Carter DSP: Transform nativeCards to placementAssets format
    let placementAssetData: any[] = [];
    let nativeCardsData: UnifiedNativeCardInput[] = [];

    if (isCarterDspEdit && prevData.nativeCards) {
      // Carter DSP: Convert nativeCards to placementAssets with templateVariables
      placementAssetData = prevData.nativeCards
        .filter(card => (card as any)?.placementId && card?.templateId)
        .map(card => {
          const cardData = card as any;
          return {
            placement_id: cardData.placementId,
            templateId: cardData.templateId || undefined,
            templateVariables: cardData.nativeTemplateVariables || undefined,
            iconWidth: cardData.iconWidth || undefined,
            iconHeight: cardData.iconHeight || undefined,
            logoWidth: cardData.logoWidth || undefined,
            logoHeight: cardData.logoHeight || undefined,
            mainImageWidth: cardData.mainImageWidth || undefined,
            mainImageHeight: cardData.mainImageHeight || undefined,
          };
        });
      nativeCardsData = []; // Empty for Carter DSP
    } else {
      // Traditional flow: Keep nativeCards, populate placementAssets from API placementAssets
      nativeCardsData = (prevData.nativeCards as UnifiedNativeCardInput[]) || [];
      placementAssetData = prevData.placementAssets
        ? prevData.placementAssets
            .filter(asset => asset?.placementId && asset?.assetUrl)
            .map(asset => ({
              placement_id: asset!.placementId!,
              asset_url: asset!.assetUrl!,
              aspect_ratio: asset!.aspectRatio || undefined,
              templateId: asset!.templateId || undefined,
              templateVariables: asset!.templateVariables || undefined,
              creativeStudioTemplateId: asset!.creativeStudioTemplateId || undefined,
            }))
        : [];
    }

    const mappedPrevData: UnifiedCreativeFormInput = {
      ...UNIFIED_CREATIVE_FORM_INITIAL_VALUES,
      adType: prevData.type || '',
      name: prevData.name || '',
      adItemId: String(prevData.adItemId || adItem?.id || ''),
      assetUrl: prevData.assetUrl || '',
      callToAction: prevData.callToAction || CallToAction.LearnMore,
      carouselCards: prevData.carouselCards ? mapCarouselCards(prevData.carouselCards) : [],
      clickUrl: prevData.clickUrl || '',
      conversionEventType: prevData.conversionEventType || 'Purchase',
      description: prevData.description || '',
      destinationUrl: prevData.destinationUrl || '',
      headline: prevData.headline || '',
      nativeCards: nativeCardsData,
      productCard: (prevData.productCard as UnifiedProductCardInput) || undefined,
      size: prevData.size || [],
      trackingUrl: prevData.trackingUrl || '',
      placementAsset: placementAssetData,
      coppaAllowed: prevData.coppaAllowed ?? false,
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
    case 'CAROUSEL':
      return values.carouselCards?.map(item => item.imageUrl).filter(Boolean) || [];
    case 'NATIVE':
      return (values.nativeCards?.map(item => item.assetUrl).filter(Boolean) as string[]) || [];
    case 'PRODUCT':
      return values.productCard?.assetUrl ? [values.productCard.assetUrl] : [];
    case 'VIDEO':
      if (Array.isArray(values.assetUrl)) {
        return values.assetUrl.filter(Boolean);
      }
      return values.assetUrl ? [values.assetUrl] : [];
    default:
      return values.placementAssets?.map(item => item.assetUrl).filter(Boolean) || [];
  }
};

export const getPlacementNames = (adItem: UnifiedAdItem): string[] => {
  return adItem?.inventory?.placements?.map((item: any) => item.name ?? '').filter((name: string) => name !== '') || [];
};

export const isAdType = (adType: string | undefined, ...types: AdItemType[]): boolean => {
  if (!adType) return false;
  return types.includes(adType as AdItemType);
};
