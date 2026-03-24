export interface UnifiedCarouselCardInput {
  assetUrl?: string;
  callToAction?: string;
  clickUrl?: string;
  description?: string;
  destinationUrl?: string;
  displayOrder?: number;
  headline?: string;
}

export interface UnifiedNativeCardInput {
  assetUrl?: string;
  description?: string;
  headline?: string;
  metadata?: JSON;
  templateId?: string;
  templateName?: string;
}

export interface UnifiedProductCardInput {
  assetUrl?: string;
  description?: string;
  id?: string;
  metadata?: JSON;
  name?: string;
  price?: string;
  rating?: string;
}

export type UnifiedCreativeFormInput = Partial<{
  name: string;
  adType: string;
  adItemId: string;
  assetUrl: string | string[];
  assetUrlByAdType?: Record<string, string | string[]>;
  callToAction: string;
  carouselCards: Array<CarouselCardInput>;
  clickUrl: string;
  conversionEventType: string;
  description: string;
  destinationUrl: string;
  headline: string;
  nativeCards: Array<UnifiedNativeCardInput>;
  productCard: UnifiedProductCardInput;
  size: Array<string>;
  trackingUrl: string;
  placementAsset: Array<PlacementAssetInput>;
  placementAssetByAdType?: Record<string, Array<PlacementAssetInput>>;
  placementAssets: Array<PlacementAssetInput>;
  formFieldsByAdType?: Record<string, {
    headline?: string;
    description?: string;
    callToAction?: string;
    clickUrl?: string;
    trackingUrl?: string;
    destinationUrl?: string;
    conversionEventType?: string;
  }>;
  coppaAllowed: boolean;
}>;
