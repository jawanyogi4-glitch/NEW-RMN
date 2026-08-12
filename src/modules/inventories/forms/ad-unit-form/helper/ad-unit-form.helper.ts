import { AdServeType, AdSlot, AdSlotInput, Maybe, SlotType } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import PlacementService from '@/services/inventory/graphql/placement/placement.service';

export type AdUnitSelectOption = {
  label: string;
  value: string;
};

/** Form values based on AdSlotInput, with UI-only fields for size inputs, tile text, and Select knownOptions. */
export type AdUnitFormValues = Omit<AdSlotInput, 'adSize' | 'tileNumber'> & {
  adWidth?: number;
  adHeight?: number;
  tileNumber?: string | null;
  placements: AdUnitSelectOption[];
  advertisers: AdUnitSelectOption[];
};

export type PlacementFormDrawerInput = {
  name: string;
  platformId: string;
  slotType: string;
};

export const AdUnitFormInitialValues: AdUnitFormValues = {
  name: '',
  platformId: '',
  slotType: '',
  adWidth: 0,
  adHeight: 0,
  pageType: '',
  placementIds: [],
  placements: [],
  roadblockEligible: true,
  auctionEligible: true,
  advertiserEligible: true,
  status: true,
  advertiserIds: [],
  advertisers: [],
  targetWindow: 'default',
  adServeType: AdServeType.Fixed,
  floorPrice: null,
  adTag: '',
  preview: false,
  tileNumber: '',
};

export const toAdSlotInput = (values: AdUnitFormValues): AdSlotInput => {
  const {
    adWidth,
    adHeight,
    placements: _placements,
    advertisers: _advertisers,
    tileNumber,
    name,
    slotType,
    ...rest
  } = values;

  const adSlot: AdSlotInput = {
    ...rest,
    name: name.trim(),
    slotType,
    adSize: slotType !== SlotType.Display ? slotType : `${adWidth}x${adHeight}`,
  };

  if (slotType === SlotType.Product) {
    adSlot.tileNumber = tileNumber?.length ? tileNumber.split(',').map(Number) : undefined;
  }

  return adSlot;
};

const PLATFORM_DESCRIPTIONS: Record<string, string> = {
  app: 'In-app ads across iOS and Android. Best for engagement and app installs.',
  'mobile app': 'In-app ads across iOS and Android. Best for engagement and app installs.',
  mweb: 'Ads on mobile-optimized websites. Best for reach and mobile conversions.',
  'mobile website': 'Ads on mobile-optimized websites. Best for reach and mobile conversions.',
  web: 'Ads on desktop and responsive sites. Best for broad reach and brand visibility.',
  website: 'Ads on desktop and responsive sites. Best for broad reach and brand visibility.',
};

const SLOT_TYPE_DESCRIPTIONS: Record<string, string> = {
  [SlotType.NativeFixed]: 'Fixed-position native content units. Best for editorial and content marketing.',
  [SlotType.Video]: 'Pre-roll, mid-roll, and outstream video. Best for storytelling and high engagement.',
  [SlotType.Product]: 'Sponsored product listings and carousels. Best for e-commerce and purchase intent.',
  [SlotType.Display]: 'Standard banner and rich media ads. Best for awareness and retargeting.',
  [SlotType.NativeDynamic]: 'Auto-optimized native ad placements. Best for scale and personalized content.',
};

export type ChoiceOption = {
  id?: string | null;
  label?: string | null;
  value?: string | null;
  image?: string;
  description?: string;
};

export const withPlatformDescriptions = <T extends ChoiceOption>(
  options: T[],
  platformTypesById?: Record<string, string>,
): Array<T & { description: string }> =>
  options.map(option => {
    const typeKey = (platformTypesById?.[String(option.value)] ?? '').toLowerCase();
    const labelKey = (option.label ?? '').toLowerCase();
    return {
      ...option,
      description: PLATFORM_DESCRIPTIONS[typeKey] ?? PLATFORM_DESCRIPTIONS[labelKey] ?? '',
    };
  });

export const withSlotTypeDescriptions = <T extends ChoiceOption>(options: T[]): Array<T & { description: string }> =>
  options.map(option => ({
    ...option,
    description: SLOT_TYPE_DESCRIPTIONS[String(option.value)] ?? '',
  }));

export const getAdUnitFormInitialValues = async (adUnit?: Maybe<AdSlot>): Promise<AdUnitFormValues> => {
  let initialValues: AdUnitFormValues = AdUnitFormInitialValues;
  if (adUnit) {
    const placementService = new PlacementService();
    const advertiserService = new AdvertiserService();
    const {
      name,
      platformId,
      slotType,
      adSize,
      pageType,
      placementIds,
      status,
      roadblockEligible,
      auctionEligible,
      advertiserEligible,
      advertiserIds,
      targetWindow,
      adServeType,
      floorPrice,
      adTag,
      preview,
      tileNumber,
    } = adUnit;

    initialValues = {
      ...initialValues,
      name: name ?? '',
      platformId,
      slotType: slotType ?? '',
      adWidth: slotType === SlotType.Display && adSize ? parseInt(adSize.split('x')[0], 10) : 0,
      adHeight: slotType === SlotType.Display && adSize ? parseInt(adSize.split('x')[1], 10) : 0,
      pageType: pageType ?? '',
      placementIds: placementIds ?? [],
      placements: [],
      roadblockEligible: roadblockEligible ?? false,
      auctionEligible: auctionEligible ?? true,
      advertiserEligible: advertiserEligible ?? true,
      status: status ?? true,
      advertiserIds: advertiserIds ?? [],
      advertisers: [],
      targetWindow: targetWindow || 'default',
      adServeType: adServeType || AdServeType.Fixed,
      floorPrice: floorPrice || 0,
      adTag: adTag ?? '',
      preview: preview ?? false,
      tileNumber: slotType === SlotType.Product && tileNumber ? tileNumber.join() : '',
    };

    if (placementIds?.length) {
      const placements = await placementService.getPlacementsByIds(placementIds, { silent: true });
      initialValues.placements = (placements.data?.placementsByIds ?? []).filter(Boolean).map(placement => ({
        label: placement?.name ?? '',
        value: String(placement?.id),
      }));
    }
    if (advertiserIds?.length) {
      const advertisers = await advertiserService.getAdvertisersByIds(advertiserIds, { silent: true });
      initialValues.advertisers = (advertisers.data?.advertisersByIds ?? []).filter(Boolean).map(advertiser => ({
        label: advertiser?.name ?? '',
        value: String(advertiser?.id),
      }));
    }
  }
  return initialValues;
};
