import {
  Maybe,
  UnifiedAdItem,
  UnifiedAdItemInput,
  UnifiedCampaign,
  BillingStrategy,
  UniversalFieldConfig,
  UnifiedPlacement,
  AudienceTargetIncludeKeywordType,
  AudienceTargetExcludeKeywordType,
  EnumDealType,
  AdAccountInput,
  SeatResponse,
  UnifiedAdSlotResponseDto,
  LabeledUrl,
} from 'types';
import { useCallback, useMemo, useState } from 'react';
import useSWR from 'swr';
import { DateUtils } from '@/components/date-picker/helper/date-utils';
import DateTimeParser from '@/lib/date-time-parser';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';
import DSPChannelsService from '@/services/dsp-channels/dsp-channels.service';
import { budgetDivideByHundred, budgetMultiplyByHundred } from '@/common/social.helper';
import useSocialChannels from '@/contexts/social-channels/social-channels.hook';
import { fetchTerritoryPolygon } from '@/components/geolocation-map/utils/territoryUtils';
import AudienceService from '@/services/audience/audience.service';
import AudiexService from '@/services/audiex/audiex.service';
import { ALL_OFFSITE_AD_TYPES } from '@/common/constants';
import { numericHelper } from '@/common/helpers';
import { showAlert } from '@/redux/actions';
import {
  buildAudienceMatchInput,
  mergeAudienceMatchWithChannels,
  buildAudienceInputFromUi,
  buildInterestChannelMatchesFromSavedAudience,
  resolveAudienceForAdItemSubmit,
} from '@/modules/social-campaign-forms/common/unified-audience-selector/interest-profile-audience.helper';
import {
  mapFirstPartyAudienceResponse,
  mapSavedFirstPartyCohorts,
} from '@/modules/social-campaign-forms/common/unified-audience-selector/first-party-audience.helper';
import { ChannelData, PlacementWithSelected } from './placement.types';
import { flattenAdvancedAdSlotChannels } from './unified-ad-slot-tree.helper';
import { AudienceUiState, UnifiedAdItemFormInput } from './social-ad-item-form-types';

export const DEFAULT_AUDIENCE_UI: AudienceUiState = {
  idealCustomerProfile: '',
  interestAudienceActive: false,
  purchaseIntentEnabled: true,
};

type TInitialValueConfigs = {
  timeZone?: string;
  campaign?: UnifiedCampaign;
  placementMappings?: Array<any>;
  seats?: SeatResponse[];
  apiPlacements?: UnifiedAdSlotResponseDto;
};

/**
 * Flattens getUnifiedAdSlotsAdvanced response (channels -> nodes -> nodes -> nodes).
 * Structure: channel.nodes[] (adType) -> adType.nodes[] (deviceType) -> deviceType.nodes[] (placement).
 * Placement has: placementId, placementName, adSlotId, aspectRatios[], sizes[].
 */
const flattenApiPlacements = (apiResponse: UnifiedAdSlotResponseDto | null | undefined) =>
  flattenAdvancedAdSlotChannels((apiResponse?.channels as ChannelData[]) ?? []);

export const getGoalStrategyInputType = (bidStrategy?: string) => {
  const isBudgetGoalStrategy = ['CPM', 'CPC', 'CPA'].includes(bidStrategy as string);
  const isPercentGoalStrategy = bidStrategy === 'CTR';
  const isMultipleGoalStrategy = bidStrategy === 'ROAS';
  if (isBudgetGoalStrategy) {
    return 'budget';
  }
  if (isPercentGoalStrategy) {
    return 'percentage';
  }
  if (isMultipleGoalStrategy) {
    return 'multiplier';
  }
};

const getBidStrategyPayloadValue = (value: string, type: Maybe<string> = '') => {
  const fieldType = getGoalStrategyInputType(type ?? '');
  if (fieldType === 'budget') {
    return budgetMultiplyByHundred(value);
  }
  return value;
};

const getBidStrategyInitialValue = (value?: string, type: string = '') => {
  if (!value) {
    return;
  }

  const fieldType = getGoalStrategyInputType(type ?? '');
  if (fieldType === 'budget') {
    return budgetDivideByHundred(Number(value));
  }
  return value;
};

export const formatBidStrategyGoalValueDisplay = (
  value?: number | string | null,
  bidStrategy?: string | null,
): string => {
  if (value == null || value === '') {
    return '--';
  }

  const normalized = getBidStrategyInitialValue(String(value), bidStrategy ?? '');
  if (normalized == null || normalized === '') {
    return '--';
  }

  const fieldType = getGoalStrategyInputType(bidStrategy ?? '');
  switch (fieldType) {
    case 'budget':
      return (
        numericHelper(normalized, {
          append: '$',
          appendPosition: 'start',
          forceTrim: true,
          trimTo: 5,
          includeZero: true,
        }) ?? '--'
      );
    case 'percentage':
      return `${normalized}%`;
    case 'multiplier':
      return `x${normalized}`;
    default:
      return String(normalized);
  }
};

export const getSocialAdItemPayload = (
  values: UnifiedAdItemInput,
  campaign?: UnifiedCampaign,
  configs: { timeZone?: string } = {},
): UnifiedAdItemInput => {
  const formValues = values as UnifiedAdItemFormInput;
  const audience = resolveAudienceForAdItemSubmit({
    audience: formValues.audience,
    audienceUi: {
      ...DEFAULT_AUDIENCE_UI,
      ...formValues.audienceUi,
    },
    firstPartyCohorts: formValues.firstPartyCohorts,
  });
  const { timeZone } = configs;
  let startDate = values.startDate;
  if (values.startImmediately) {
    startDate = DateTimeParser.tz(timeZone as string) as any;
  }
  startDate = DateUtils.getStartDateInUTC(startDate, timeZone);

  const payload: UnifiedAdItemInput = {
    campaignId: campaign?.id as string,
    name: values.name as string,
    startImmediately: values.startImmediately,
    startDate,
    endDate: DateUtils.getEndDateInUTC(values.endDate, timeZone),
    adTypes: values.adTypes,
    adAccounts: values.adAccounts,
    blockedDomains: values.blockedDomains,
    blockedApps: values.blockedApps,
    blockedCategories: values.blockedCategories,
    budgetPacing: values.budgetPacing,
    categories: values.categories,
    context: values.context,
    currency: values.currency,
    dailyBudget: budgetMultiplyByHundred(values.dailyBudget),
    dealType: values.dealType,
    dealDetail: {
      dealIds: values.dealDetail?.dealIds,
      price: budgetMultiplyByHundred(values.dealDetail?.price),
      exchange: values.dealDetail?.exchange,
    },
    devices: values.devices,
    frequencyCap: values.frequencyCap || null,
    frequencyCapDurationDays: values.frequencyCapDurationDays || 1,
    bidStrategyGoalValue: getBidStrategyPayloadValue(values.bidStrategyGoalValue, values.bidStrategy),
    genders: values.genders,
    platforms: values.platforms,
    geographies: (() => {
      const mappedGeographies = values.geographies?.map(geo => ({
        locationId: (geo as any)?.id || (geo as any)?.locationId,
        lat: geo.lat,
        lng: geo.lng,
        country: geo.country ?? null,
        state: geo?.state || null,
        city: geo?.city || null,
        rangeInKms: (geo as any)?.geometryData ? null : geo.rangeInKms,
      }));
      return mappedGeographies;
    })(),
    goalBid: budgetMultiplyByHundred(values.goalBid),
    interests: values.interests,
    bidStrategy: values.bidStrategy,
    inventory: values.inventory,
    languages: values.languages,
    lifetimeBudget: budgetMultiplyByHundred(values.lifetimeBudget),
    maxAge: values.maxAge,
    maxBid: budgetMultiplyByHundred(values.maxBid),
    minAge: values.minAge,
    channelSpecificDetails: formValues.channelSpecificDetails && {
      youtubeChannelLinks: (formValues.channelSpecificDetails.youtubeChannelLinks || []).map(item => ({
        label: item.label,
        url: item.url,
      })),
      youtubeVideoLinks: (formValues.channelSpecificDetails.youtubeVideoLinks || []).map(item => ({
        label: item.label,
        url: item.url,
      })),
      websiteUrls: formValues.channelSpecificDetails.websiteUrls || [],
      appLinks: formValues.channelSpecificDetails.appLinks || [],
    },
    autoOptimizeCohort: Boolean(values.autoOptimizeCohort),
    ...(audience ? { audience } : {}),
  };
  return payload;
};

export const getSocialAdItemInitialValues = async (
  prevData?: Maybe<UnifiedAdItem>,
  configs: TInitialValueConfigs = {
    timeZone: '',
    campaign: undefined,
  },
) => {
  const { timeZone = '', campaign, seats: preloadedSeats, apiPlacements: preloadedApiPlacements } = configs;
  const startDate =
    campaign?.startDate ||
    DateTimeParser.tz(timeZone).add(1, 'hour').set('minute', 0).set('seconds', 0).set('milliseconds', 0).utc();
  const endDate =
    campaign?.endDate || DateTimeParser.tz(timeZone).add(1, 'hour').endOf('day').set('milliseconds', 0).utc();

  let channelResponse: any[];
  if (preloadedSeats && preloadedSeats.length > 0) {
    channelResponse = preloadedSeats;
  } else {
    const socialChannelService = new DSPChannelsService();
    channelResponse = (await socialChannelService.getSeats({ filters: {} }, { silent: true })) ?? [];
  }

  const uniqueChannels = new Map<string, { adAccount: string; dspCode: string; seatId: string }>();
  channelResponse?.forEach((channel: any) => {
    if (channel.channelCode && !uniqueChannels.has(channel.channelCode)) {
      const firstSeatId = channel.seats?.[0]?.id || '';
      uniqueChannels.set(channel.channelCode, {
        adAccount: firstSeatId,
        dspCode: channel.channelCode,
        seatId: firstSeatId === '' ? null : firstSeatId,
      });
    }
  });

  // Determine if startImmediately should be checked by default
  // Only check it if campaign start date is not in the future
  const isCampaignStartDateInFuture = campaign?.startDate
    ? DateTimeParser().isBefore(DateTimeParser(campaign.startDate))
    : false;
  const defaultStartImmediately = !isCampaignStartDateInFuture;

  const InitialValues = {
    campaignId: campaign?.id,
    name: '',
    startImmediately: defaultStartImmediately,
    startDate,
    endDate,
    adTypes: [],
    // adAccounts: Array.from(uniqueChannels.values()),
    adAccounts: [],
    budgetPacing: 'UNIFORM',
    context: {
      categories: [],
      matchType: AudienceTargetIncludeKeywordType.BroadMatch,
      negativeMatchType: AudienceTargetExcludeKeywordType.ExactMatch,
      keywords: [],
      negativeKeywords: [],
    },
    currency: 'USD',
    dealType: EnumDealType.OpenAuction,
    dealDetail: {
      dealIds: [],
      price: 0,
      exchange: [],
    },
    devices: [],
    frequencyCap: 7,
    frequencyCapDurationDays: 1,
    genders: [],
    geographies: [],
    goalBid: 0,
    platforms: [],
    dailyBudget: 0,
    lifetimeBudget: campaign?.totalBudget ? budgetDivideByHundred(campaign.totalBudget) : 0,
    maxBid: 0,
    inventory: {
      sellerTypes: 'DIRECT',
      sourceDomains: [],
      sourceApps: [],
      adPositions: [],
      placements: [],
    },
    // blockedPublishers: [],
    blockedDomains: [],
    blockedApps: [],
    blockedCategories: [],
    interests: [],
    languages: ['EN_US'],
    maxAge: null,
    minAge: null,
    bidStrategy: BillingStrategy.Cpm,
    bidStrategyGoalValue: '',
    firstPartyCohorts: [],
    audienceUi: DEFAULT_AUDIENCE_UI,
    channelSpecificDetails: {
      youtubeChannelLinks: [],
      youtubeVideoLinks: [],
      websiteUrls: [],
      appLinks: [],
    },
    autoOptimizeCohort: false,
  };

  const transformedAdAccounts = prevData?.adAccounts?.map((account: any) => {
    const channelData = channelResponse?.find((ch: any) => ch.channelCode === account.dspCode);

    let seatId = account.seatId !== undefined ? account.seatId ?? '' : account.adAccount || '';

    if (channelData?.seats && seatId !== '') {
      const matchingSeat = channelData.seats.find((seat: any) => (seat?.id ?? '') === seatId);
      if (!matchingSeat) {
        seatId = channelData.seats[0]?.id ?? '';
      }
    }

    return {
      adAccount: seatId,
      dspCode: account.dspCode,
      seatId: seatId === '' ? null : seatId,
    };
  });

  const basePayload = {
    ...InitialValues,
    id: prevData?.id as string,
    startImmediately: prevData?.startImmediately ?? InitialValues.startImmediately,
    campaignId: prevData?.campaignId || InitialValues.campaignId,
    startDate: prevData?.startDate || InitialValues.startDate,
    endDate:
      prevData?.id && !DateUtils.isEOD(prevData.endDate || InitialValues.endDate, timeZone)
        ? DateTimeParser.utc(prevData?.endDate).add(1, 'second')
        : prevData?.endDate || InitialValues.endDate,
    name: prevData?.name,
    adAccounts: transformedAdAccounts || InitialValues.adAccounts,
    adTypes: prevData?.adTypes || InitialValues.adTypes,
    // blockedPublishers: prevData?.blockedPublishers || InitialValues.blockedPublishers,
    blockedDomains: prevData?.blockedDomains || InitialValues.blockedDomains,
    blockedApps: prevData?.blockedApps || InitialValues.blockedApps,
    blockedCategories: prevData?.blockedCategories || InitialValues.blockedCategories,
    budgetPacing: prevData?.budgetPacing || InitialValues.budgetPacing,
    context: {
      categories: prevData?.context?.categories || InitialValues.context?.categories,
      matchType: prevData?.context?.matchType || InitialValues.context?.matchType,
      negativeMatchType: prevData?.context?.negativeMatchType || InitialValues.context?.negativeMatchType,
      keywords: prevData?.context?.keywords || InitialValues.context?.keywords,
      negativeKeywords: prevData?.context?.negativeKeywords || InitialValues.context?.negativeKeywords,
    },
    currency: prevData?.currency || InitialValues.currency,
    dailyBudget:
      prevData?.dailyBudget != null ? budgetDivideByHundred(prevData.dailyBudget) : InitialValues.dailyBudget,
    dealType: prevData?.dealType || InitialValues?.dealType,
    dealDetail: {
      dealIds: prevData?.dealDetail?.dealIds || InitialValues.dealDetail?.dealIds,
      price:
        prevData?.dealDetail?.price != null
          ? budgetDivideByHundred(prevData.dealDetail.price)
          : InitialValues.dealDetail?.price,
      exchange: prevData?.dealDetail?.exchange || InitialValues.dealDetail?.exchange,
    },
    devices: prevData?.devices && prevData.devices.length > 0 ? prevData.devices : InitialValues.devices, // null becomes empty array
    platforms: prevData?.platforms?.[0] === undefined ? 'ALL' : prevData?.platforms?.[0] || InitialValues.platforms,
    frequencyCap: prevData?.frequencyCap || InitialValues.frequencyCap,
    frequencyCapDurationDays: prevData?.frequencyCapDurationDays || InitialValues.frequencyCapDurationDays,
    genders: prevData?.genders && prevData.genders.length > 0 ? prevData.genders : InitialValues.genders, // null becomes empty array
    geographies: prevData?.geographies || InitialValues.geographies,
    goalBid: prevData?.goalBid != null ? budgetDivideByHundred(prevData.goalBid) : InitialValues.goalBid,
    interests: prevData?.interests || InitialValues.interests,
    inventory: prevData?.inventory
      ? {
          sellerTypes: prevData.inventory.sellerTypes?.[0] || InitialValues.inventory?.sellerTypes,
          sourceDomains: prevData.inventory.sourceDomains || InitialValues.inventory?.sourceDomains,
          sourceApps: prevData.inventory.sourceApps || InitialValues.inventory?.sourceApps,
          placements: prevData.inventory.placements || InitialValues.inventory?.placements,
          adPositions: prevData.inventory.adPositions || InitialValues.inventory?.adPositions,
        }
      : InitialValues.inventory,
    bidStrategy: prevData?.bidStrategy || InitialValues.bidStrategy,
    bidStrategyGoalValue:
      getBidStrategyInitialValue(prevData?.bidStrategyGoalValue, prevData?.bidStrategy ?? '') ||
      InitialValues.bidStrategyGoalValue,
    languages: prevData?.languages || InitialValues.languages,
    lifetimeBudget:
      prevData?.lifetimeBudget != null ? budgetDivideByHundred(prevData.lifetimeBudget) : InitialValues.lifetimeBudget,
    maxAge: prevData?.maxAge != null ? prevData.maxAge : InitialValues.maxAge,
    maxBid: prevData?.maxBid != null ? budgetDivideByHundred(prevData.maxBid) : InitialValues.maxBid,
    minAge: prevData?.minAge != null ? prevData.minAge : InitialValues.minAge,
    firstPartyCohorts:
      mapSavedFirstPartyCohorts(prevData?.audience?.firstPartyCohorts) || InitialValues.firstPartyCohorts,
    channelSpecificDetails: {
      youtubeChannelLinks:
        prevData?.channelSpecificDetails?.youtubeChannelLinks
          ?.filter((item): item is LabeledUrl => Boolean(item))
          .map(item => ({ label: item.label ?? undefined, url: item.url ?? undefined })) ||
        InitialValues.channelSpecificDetails.youtubeChannelLinks,
      youtubeVideoLinks:
        prevData?.channelSpecificDetails?.youtubeVideoLinks
          ?.filter((item): item is LabeledUrl => Boolean(item))
          .map(item => ({ label: item.label ?? undefined, url: item.url ?? undefined })) ||
        InitialValues.channelSpecificDetails.youtubeVideoLinks,
      websiteUrls:
        (prevData?.channelSpecificDetails?.websiteUrls?.filter(Boolean) as string[]) ||
        InitialValues.channelSpecificDetails.websiteUrls,
      appLinks:
        (prevData?.channelSpecificDetails?.appLinks?.filter(Boolean) as string[]) ||
        InitialValues.channelSpecificDetails.appLinks,
    },
    audienceUi: (() => {
      const savedAudience = prevData?.audience;
      const hasInterestAudience = Boolean(savedAudience?.brief?.trim());
      if (!hasInterestAudience) {
        return DEFAULT_AUDIENCE_UI;
      }
      const interestChannelMatches = buildInterestChannelMatchesFromSavedAudience(savedAudience?.interests);
      return {
        ...DEFAULT_AUDIENCE_UI,
        idealCustomerProfile: savedAudience?.brief ?? '',
        interestAudienceActive: true,
        interestChannelMatches,
      };
    })(),
    autoOptimizeCohort: (() => {
      const saved = (prevData as { autoOptimizeCohort?: boolean | null } | undefined)?.autoOptimizeCohort;
      if (typeof saved === 'boolean') {
        return saved;
      }
      return Boolean(prevData?.audience?.brief?.trim());
    })(),
  };

  if (prevData?.context?.categories?.length) {
    const pageCategoryService = new UnifiedAdItemService();
    if (Number(prevData?.context?.categories?.length) > 0) {
      const pageCategoriesResponse = await pageCategoryService.getOffsiteCategories(
        {
          page: 1,
          pageSize: prevData?.context?.categories?.length,
          filters: {
            sourceIds: prevData?.context?.categories,
          },
          sort: '',
        },
        { silent: true },
      );
      basePayload.context.categories = (pageCategoriesResponse?.content as unknown as string[]) ?? [];
    }
  }

  if (Array.isArray(prevData?.inventory?.placements) && (prevData?.inventory?.placements as any)?.length > 0) {
    const placementService = new UnifiedAdItemService();

    try {
      const channels = prevData?.adAccounts?.map(adAccount => adAccount?.dspCode).filter(Boolean) as string[];
      const adTypes =
        Number(prevData?.adTypes?.length) > 0
          ? (prevData?.adTypes as Array<string>)
          : prevData?.adType
          ? [prevData?.adType]
          : ['DEFAULT_AD_TYPE'];

      const apiPlacements =
        preloadedApiPlacements ??
        (await placementService.getUnifiedAdSlotsAdvanced(
          {
            filter: {
              channels,
              adTypes,
              deviceTypes: prevData?.devices,
              placementIds:
                (prevData?.inventory?.placements
                  ?.map((placement: UnifiedPlacement & { placementId?: string | number }) =>
                    String((placement as any).placementId ?? placement.groupId ?? ''),
                  )
                  ?.filter(Boolean) as string[]) || [],
              dealType: prevData?.dealType as string,
              ...(campaign?.objective ? { campaignObjectives: [campaign.objective] } : {}),
            },
          },
          { silent: true },
        ));

      const flattenedApiPlacements = flattenApiPlacements(apiPlacements);

      const updatedPlacements: PlacementWithSelected[] = (prevData?.inventory?.placements ?? [])
        .map(placement => {
          const placementKey = placement.groupId ?? (placement as any).placementId;
          const apiMatch = flattenedApiPlacements.find(
            api => api.placementId === placementKey || String(api.placementId) === String(placementKey),
          );

          if (!apiMatch) return null;

          const savedAdExchange = Array.isArray(placement.adExchange)
            ? (placement.adExchange.filter(Boolean) as string[])
            : undefined;

          return {
            ...apiMatch,
            adExchange: savedAdExchange?.length ? savedAdExchange : apiMatch.adExchange,
          } as PlacementWithSelected;
        })
        .filter((placement): placement is PlacementWithSelected => Boolean(placement));

      basePayload.inventory.placements = updatedPlacements.map((placement: PlacementWithSelected) => ({
        placementId: placement.placementId,
        placementName: placement.placementName,
        channelName: placement.channelName,
        campaignObjectiveName: placement.campaignObjectiveName,
        adTypeName: placement.adTypeName,
        deviceTypeName: placement.deviceTypeName,
        adSlotId: placement.adSlotId,
        dimensions: placement.dimensions,
        aspectRatio: placement.aspectRatio,
        adExchange: placement.adExchange,
      })) as UnifiedPlacement[];
    } catch (error) {
      console.error('Error fetching placement data:', error);
      basePayload.inventory.placements = prevData?.inventory?.placements as any;
    }
  } else {
    basePayload.inventory.placements = [];
  }

  // Fetch territory boundaries for locations with rangeInKms: null
  if (prevData?.geographies && prevData.geographies.length > 0) {
    const geographiesWithTerritories = await Promise.all(
      prevData.geographies.map(async (item: any) => {
        const geography = {
          country: item.country,
          state: item.state,
          city: item.city,
          zipCode: item.zipCode,
          id: item.locationId,
          lat: item.lat,
          lng: item.lng,
          rangeInKms: item.rangeInKms,
        };

        // If rangeInKms is null, fetch territory geometry
        if (item.rangeInKms === null && item.city) {
          try {
            const territoryGeometry = await fetchTerritoryPolygon(item.city, item.state, item.country);
            if (territoryGeometry) {
              return {
                ...geography,
                geometryData: territoryGeometry,
              };
            }
          } catch (error) {
            console.error('Error fetching territory for', item.city, error);
          }
        }

        return geography;
      }),
    );
    basePayload.geographies = geographiesWithTerritories;
  }

  return { ...prevData, ...basePayload };
};

interface CleanValue {
  value: string;
  label: string;
}

export const getUnifiedFieldsAndValues = (
  configData: UniversalFieldConfig[] | undefined,
  targetFieldName: string,
): CleanValue[] => {
  if (!configData) {
    return [];
  }

  const fieldConfig = configData.find(config => config.field === targetFieldName);

  if (!fieldConfig) {
    return [];
  }

  const cleanValues: CleanValue[] =
    fieldConfig.values?.map(valueItem => {
      const { dspMappings: __dspMappings, __typename, ...cleanValue } = valueItem;
      return {
        value: cleanValue.value,
        label: cleanValue.name,
      };
    }) || [];

  return cleanValues;
};

export const chipInputFields = [
  // {
  //   id: 'interests',
  //   label: 'Interests',
  //   placeholder: 'Write interest name',
  //   valueKey: 'interests',
  // },
  {
    id: 'blocked-apps',
    label: 'Blocked Apps',
    placeholder: 'Write blocked app name',
    valueKey: 'blockedApps',
  },
  {
    id: 'blocked-categories',
    label: 'Blocked Categories',
    placeholder: 'Write blocked category name',
    valueKey: 'blockedCategories',
  },
  {
    id: 'blocked-domains',
    label: 'Blocked Publisher Domains',
    placeholder: 'Write blocked publisher name',
    valueKey: 'blockedDomains',
  },
];

/**
 * Flattens placement data from either getUnifiedAdSlots (channel.data) or
 * getUnifiedAdSlotsAdvanced (channel.nodes -> adType.nodes -> deviceType.nodes).
 */
export const flattenPlacementData = (channels: ChannelData[]): PlacementWithSelected[] => {
  const flattened: PlacementWithSelected[] = [];

  channels?.forEach(channel => {
    const nodes = (channel as ChannelData & { nodes?: unknown[] }).nodes;
    if (nodes && Array.isArray(nodes)) {
      flattened.push(...flattenAdvancedAdSlotChannels([channel]));
      return;
    }

    // Legacy structure: getUnifiedAdSlots (channel.data -> data -> data)
    channel.data?.forEach((campaignObjective: any) => {
      campaignObjective.data?.forEach((adType: any) => {
        adType.data?.forEach((placement: any) => {
          flattened.push({
            ...placement,
            channelName: channel.channelName || undefined,
            campaignObjectiveName: campaignObjective.campaignObjectiveName || undefined,
            adTypeName: adType.adTypeName || undefined,
            aspectRatio:
              placement?.aspectRatio || placement?.metadata?.aspect_ratio
                ? String(placement?.aspectRatio || placement?.metadata?.aspect_ratio)
                : undefined,
            isSelected: false,
          });
        });
      });
    });
  });

  return flattened;
};

export const getBreadCrumbForPlacement = (placement: PlacementWithSelected): string[] => {
  const breadcrumbs: string[] = [];

  if (placement.channelName) breadcrumbs.push(placement.channelName);
  if (placement.campaignObjectiveName) breadcrumbs.push(placement.campaignObjectiveName);
  if (placement.adTypeName) breadcrumbs.push(placement.adTypeName);
  if (placement.deviceTypeName) breadcrumbs.push(placement.deviceTypeName);
  if (placement.platformName) breadcrumbs.push(placement.platformName);
  // if (placement.placementGroupName) breadcrumbs.push(placement.placementGroupName);

  return breadcrumbs;
};

export const groupPlacementsByHierarchy = (placements: PlacementWithSelected[]) => {
  const grouped = new Map();

  placements?.forEach(placement => {
    const hierarchyKey = `${placement.channelName}-${placement.campaignObjectiveName}-${placement.adTypeName}-${placement.deviceTypeName}`;

    if (!grouped.has(hierarchyKey)) {
      grouped.set(hierarchyKey, {
        hierarchy: getBreadCrumbForPlacement(placement),
        placements: [],
      });
    }

    grouped.get(hierarchyKey).placements.push(placement);
  });

  return Array.from(grouped.values());
};

export const useAdTypePickerForSocialAd = (
  config: Partial<{ data: any; adItem: UnifiedAdItem; values: UnifiedAdItemFormInput }>,
) => {
  const { data, adItem, values } = config;

  // Get supported ad types from the API config (based on selected channels)
  const supportedAdTypes = useMemo(() => {
    return new Set(getUnifiedFieldsAndValues(data, 'ad_type').map(item => item.value.toUpperCase()));
  }, [data]);

  const adTypeOptions = useMemo(() => {
    // Always show all ad types from the constant, disable unsupported ones
    const allAdTypes = ALL_OFFSITE_AD_TYPES.map(item => {
      const isSupported = supportedAdTypes.has(item.value);
      // Locked if already selected in edit mode (cannot be deselected)
      const isLockedByEditMode = Number(adItem?.adTypes?.length) > 0 && adItem?.adTypes.includes(item.value);
      return {
        label: item.label,
        value: item.value,
        disabled: !isSupported || isLockedByEditMode,
      };
    });

    return allAdTypes;
  }, [supportedAdTypes, adItem]);

  // Get only enabled ad types for "All Ad Types" toggle (supported and not locked)
  const enabledAdTypeOptions = useMemo(() => {
    return adTypeOptions.filter(item => !item.disabled);
  }, [adTypeOptions]);

  // Filter current selection to only include valid (supported) ad types + locked ones from edit mode
  const getValidAdTypesFromSelection = useCallback(
    (currentSelection: Array<string> | undefined) => {
      if (!currentSelection) return [];
      const lockedTypes = (adItem?.adTypes as Array<string>) ?? [];
      // Keep ad types that are either supported OR locked from edit mode
      return currentSelection.filter(adType => supportedAdTypes.has(adType) || lockedTypes.includes(adType));
    },
    [supportedAdTypes, adItem],
  );

  // Get valid ad types from current selection for toggle state calculation
  const validSelectedAdTypes = useMemo(() => {
    return getValidAdTypesFromSelection(values?.adTypes);
  }, [values?.adTypes, getValidAdTypesFromSelection]);

  // Check if all enabled ad types are selected (using only valid selections)
  let isAllAdTypesChecked =
    enabledAdTypeOptions.length > 0 && enabledAdTypeOptions.every(opt => validSelectedAdTypes.includes(opt.value));

  const isAllAdTypeToggleDisabled = enabledAdTypeOptions.length === 0;

  if (isAllAdTypeToggleDisabled) {
    adTypeOptions.forEach(item => {
      if (validSelectedAdTypes.includes(item.value)) {
        isAllAdTypesChecked = true;
      }
    });
  }

  const getAdTypesForAllToggle = (checked: boolean) => {
    const lockedTypes = (adItem?.adTypes as Array<string>) ?? [];
    const enabledValues = enabledAdTypeOptions.map(item => item.value);

    if (checked) {
      const combined = [...lockedTypes, ...enabledValues];
      return Array.from(new Set(combined));
    }

    return lockedTypes;
  };

  const lockedAdTypes = useMemo(() => {
    return (adItem?.adTypes as Array<string>) ?? [];
  }, [adItem]);

  const isChannelCompatibleWithLockedAdTypes = useCallback(
    (channelAdTypes: Array<string> | undefined) => {
      if (lockedAdTypes.length === 0) return true;
      if (!channelAdTypes || channelAdTypes.length === 0) return true;
      const normalizedChannel = channelAdTypes.map(t => String(t).toUpperCase());
      return lockedAdTypes.every(lockedType => normalizedChannel.includes(String(lockedType).toUpperCase()));
    },
    [lockedAdTypes],
  );

  const getCommonSupportedAdTypes = useCallback((channels: Array<{ adTypes?: Array<string> }>) => {
    if (channels.length === 0) return new Set<string>();
    const firstChannelTypes = new Set(channels[0]?.adTypes ?? []);
    for (let i = 1; i < channels.length; i++) {
      const channelTypes = new Set(channels[i]?.adTypes ?? []);
      Array.from(firstChannelTypes).forEach(type => {
        if (!channelTypes.has(type)) {
          firstChannelTypes.delete(type);
        }
      });
    }
    return firstChannelTypes;
  }, []);

  return {
    adTypeOptions,
    supportedAdTypes,
    lockedAdTypes,
    isAllAdTypesChecked,
    isAllAdTypeToggleDisabled,
    getAdTypesForAllToggle,
    getValidAdTypesFromSelection,
    isChannelCompatibleWithLockedAdTypes,
    getCommonSupportedAdTypes,
  };
};

export const useChannelPickerForSocialAd = (config: Partial<{ values: UnifiedAdItemFormInput }>) => {
  const { values } = config;
  const { activeSeats } = useSocialChannels();

  // Use active seats as available channels
  const availableChannels = activeSeats;

  // Get unique channel codes for comparison
  const uniqueChannelCodes = useMemo(() => {
    const codes = new Set<string>();
    activeSeats.forEach(seat => {
      if (seat?.channelCode) {
        codes.add(seat.channelCode);
      }
    });
    return Array.from(codes);
  }, [activeSeats]);

  const selectedChannels = useMemo(() => {
    if (!Array.isArray(values?.adAccounts)) return [];

    return (
      values?.adAccounts.map(account => ({
        adAccount: account.adAccount,
        dspCode: account.dspCode,
      })) ?? []
    );
  }, [values?.adAccounts]);

  // Check if all unique channels are selected (not all accounts)
  const selectedChannelCodes = useMemo(() => {
    return new Set(selectedChannels.map(sc => sc.dspCode));
  }, [selectedChannels]);

  const isAllChannelSelected =
    uniqueChannelCodes.length > 0 && uniqueChannelCodes.every(code => selectedChannelCodes.has(code));

  const getChannelsForAllToggle = (checked: boolean) => {
    if (checked) {
      // For each unique channel, select the first seat
      return activeSeats.map(seat => {
        const firstSeatId = seat.seats?.[0]?.id || '';
        return {
          adAccount: firstSeatId,
          dspCode: seat.channelCode || '',
          seatId: firstSeatId === '' ? null : firstSeatId,
        };
      });
    }
    return [];
  };

  return {
    availableChannels,
    selectedChannels,
    isAllChannelSelected,
    getChannelsForAllToggle,
  };
};

export const useFirstPartyAudienceForAdItem = ({ channels }: { channels?: Array<AdAccountInput> }) => {
  const audiexService = useMemo(() => new AudiexService(), []);
  const [search, setSearch] = useState<string>();

  const channelCodes = useMemo(
    () =>
      Array.from(
        new Set((channels ?? []).map(item => item.dspCode).filter((code): code is string => Boolean(code?.trim()))),
      ),
    [channels],
  );

  const { data, isLoading, isValidating } = useSWR(
    channelCodes.length > 0 ? { key: 'first-party-audience', channels: channelCodes } : null,
    payload => audiexService.getFirstPartyAudience({ channels: payload.channels }, { silent: true }),
  );

  const list = useMemo(() => {
    const mapped = mapFirstPartyAudienceResponse(data);
    if (!search?.trim()) {
      return mapped;
    }
    const query = search.trim().toLowerCase();
    return mapped.filter(cohort => cohort.cohortName.toLowerCase().includes(query));
  }, [data, search]);

  const handleSearch = useCallback((value?: string) => {
    setSearch(value);
  }, []);

  const handleScroll = useCallback(() => {}, []);

  return { list, isLoading: isLoading || isValidating, handleSearch, handleScroll };
};

/** @deprecated Use useFirstPartyAudienceForAdItem */
export const useOffsiteCohortForAdItem = useFirstPartyAudienceForAdItem;

export const useAudienceMatch = () => {
  const audienceService = useMemo(() => new AudienceService(), []);

  const fetchAudienceMatch = useCallback(
    async ({ brief, adAccounts }: { brief: string; adAccounts: Array<AdAccountInput | null | undefined> }) => {
      const input = buildAudienceMatchInput(brief, adAccounts);
      if (!input) {
        if (!brief.trim()) {
          showAlert({ title: 'Enter an ideal customer profile to build an interest audience.', variant: 'warning' });
        } else {
          showAlert({
            title: 'Select at least one channel in Ad Item Setup before building an interest audience.',
            variant: 'warning',
          });
        }
        return undefined;
      }

      try {
        const response = await audienceService.getAudienceMatch(input, { silent: false });
        if (!response) {
          showAlert({ title: 'Unable to build interest audience. Please try again.', variant: 'danger' });
          return undefined;
        }
        return mergeAudienceMatchWithChannels(input.channels, response);
      } catch {
        showAlert({ title: 'Unable to build interest audience. Please try again.', variant: 'danger' });
        return undefined;
      }
    },
    [audienceService],
  );

  return { fetchAudienceMatch };
};

export { buildAudienceInputFromUi, buildInterestChannelMatchesFromSavedAudience, resolveAudienceForAdItemSubmit };
