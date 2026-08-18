import { formatMediaPlanDisplayString } from '../../../common/helpers';

export interface CohortItem {
  id?: number;
  name: string;
}

export interface YoutubeTargetingItem {
  url: string;
  label: string;
}

interface SearchKeywordItem {
  keyword: string;
  matchType?: string;
}

export interface KeywordTargetingSection {
  title: string;
  items: string[];
}
export interface KeyedTargetingGroup {
  label: string;
  values: string[];
}

export interface AdTargetingSectionData {
  pageCategories: string[];
  keywords: KeywordTargetingSection | null;
  searchKeywords: KeywordTargetingSection | null;
  negativeKeywords: KeywordTargetingSection | null;
  geoLocations: string[];
  devices: string[];
  deviceGroups: KeyedTargetingGroup[];
  platforms: string[];
  placements: string[];
  genders: string[];
  ageGroups: string[];
  ageRanges: string[];
  operatingSystems: string[];
  cohorts: CohortItem[];
  thirdPartyAudiences: string[];
  targetingYoutubeChannel: YoutubeTargetingItem[];
  targetingYoutubeVideo: YoutubeTargetingItem[];
}

interface DspTranslation {
  key: string;
  value: any;
  type?: string;
}

const findDspValue = (translations: DspTranslation[], key: string) => {
  const val = translations.find(t => t.key === key)?.value ?? null;
  // Treat an empty array as "not present" so callers can fall through to the next candidate key.
  if (Array.isArray(val) && val.length === 0) return null;
  return val;
};
const THIRD_PARTY_AUDIENCE_DSP_KEYS = [
  /** DV360 — 3rd party / partner audiences in channel-status dspTranslations */
  'firstPartyAndPartnerAudienceTargeting',
  'thirdPartyAudience',
  'thirdPartyAudiences',
  'targetingThirdPartyAudiences',
  'customAudiences',
  'audienceSegments',
  'googleAudiences',
];

const joinLocationParts = (...parts: Array<string | undefined | null>): string => {
  const normalized: string[] = [];
  parts.forEach(part => {
    const trimmed = part?.trim();
    if (!trimmed) return;
    if (normalized.length > 0 && normalized[normalized.length - 1].toLowerCase() === trimmed.toLowerCase()) return;
    normalized.push(trimmed);
  });
  return normalized.join(', ');
};

const parseAudienceDisplayValues = (value: unknown): string[] => {
  if (value == null || value === '') return [];
  if (typeof value === 'string') return value.trim() ? [value.trim()] : [];
  if (Array.isArray(value)) {
    return value.flatMap(item => parseAudienceDisplayValues(item)).filter(Boolean);
  }
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const label =
      record.name ?? record.displayName ?? record.label ?? record.value ?? record.audienceName ?? record.segmentName;
    if (typeof label === 'string' && label.trim()) return [label.trim()];
  }
  return [];
};

const findFirstDspValue = (translations: DspTranslation[], keys: string[]) => {
  for (const key of keys) {
    const val = findDspValue(translations, key);
    if (val != null) return val;
  }
  return null;
};

const POSSIBLE_CITY_KEYS = ['city', 'City', 'CITY'];
const POSSIBLE_STATE_KEYS = ['state', 'region', 'province', 'area', 'subdivision', 'admin_area'];
const POSSIBLE_COUNTRY_KEYS = [
  'country',
  'country_name',
  'countryName',
  'adItem_geolocation_country',
  'country_code',
  'countryCode',
  'value',
];

const findGeoField = (geo: Record<string, any>, possibleKeys: string[]): string | undefined =>
  possibleKeys.flatMap(key => [geo[key], geo[key.toLowerCase()], geo[key.toUpperCase()]]).find(Boolean);

const formatGeoLocation = (geo: Record<string, any>): string => {
  if (!geo) return '';
  if (typeof geo === 'string') return geo;
  if (geo.type && geo.value && typeof geo.value === 'string') {
    return geo.value;
  }

  const locationFieldSets = [
    ['adItem_geolocation_city', 'adItem_geolocation_state', 'adItem_geolocation_country'],
    ['adItem_city', 'adItem_state', 'adItem_country'],
    ['city', 'state', 'country', 'countryCode', 'region', 'zipcode'],
  ];

  for (const fields of locationFieldSets) {
    const parts = fields.map(field => geo[field]).filter(Boolean);
    if (parts.length > 0) {
      let result = joinLocationParts(...(parts as string[]));
      if (geo.rangeInKms) {
        result += ` (within ${geo.rangeInKms} km)`;
      }
      return result;
    }
  }

  const city = findGeoField(geo, POSSIBLE_CITY_KEYS);
  const state = findGeoField(geo, POSSIBLE_STATE_KEYS);
  const country = findGeoField(geo, POSSIBLE_COUNTRY_KEYS);
  const legacy = joinLocationParts(city, state, country);
  if (legacy) return legacy;

  return geo.name || geo.displayName || '';
};

const parseAge = (val: any): number | string | null => {
  if (val == null) return null;
  if (typeof val === 'number') return val;
  if (typeof val === 'string') {
    const num = Number(val);
    return Number.isFinite(num) ? num : val;
  }
  return null;
};

const formatAgeValue = (val: number | string): string => {
  if (typeof val === 'number') return String(val);
  return val.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/\s*Plus$/, '+');
};

const buildAgeRanges = (ageMin: number | string | null, ageMax: number | string | null): string[] => {
  if (ageMin == null && ageMax == null) return [];
  const minStr = ageMin != null ? formatAgeValue(ageMin) : null;
  const maxStr = ageMax != null ? formatAgeValue(ageMax) : null;
  if (minStr && maxStr) return [`${minStr} - ${maxStr}`];
  if (minStr) return [`${minStr}+`];
  return [`Up to ${maxStr}`];
};

const formatAgeRangeToken = (val: string): string => {
  if (val.startsWith('AGE_RANGE_')) {
    const rest = val.slice('AGE_RANGE_'.length);
    if (rest.endsWith('_PLUS')) {
      return `${rest.replace(/_PLUS$/, '').replace(/_/g, '-')} +`;
    }
    const parts = rest.split('_');
    if (parts.length === 2) return `${parts[0]} - ${parts[1]}`;
  }
  return formatAgeValue(val);
};

const ensureAgeRangeArray = (value: unknown): string[] => {
  if (typeof value === 'string' && value.trim()) return [formatAgeRangeToken(value.trim())];
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0).map(formatAgeRangeToken);
};

const ensureStringArray = (value: unknown): string[] => {
  if (typeof value === 'string' && value.trim().length > 0) return [value];
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
};

const formatSearchKeyword = (item: SearchKeywordItem): string =>
  item.matchType ? `${item.keyword} (${formatMediaPlanDisplayString(item.matchType)})` : item.keyword;

const isSearchKeywordItem = (value: unknown): value is SearchKeywordItem =>
  typeof value === 'object' && value !== null && typeof (value as SearchKeywordItem).keyword === 'string';

const buildKeywordSection = (
  title: string,
  rawItems: unknown,
  rawMatchType: unknown,
): KeywordTargetingSection | null => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) return null;

  if (rawItems.every(isSearchKeywordItem)) {
    const items = rawItems.reduce<string[]>((acc, item) => {
      if (item.keyword.trim().length > 0) acc.push(formatSearchKeyword(item));
      return acc;
    }, []);
    return items.length > 0 ? { title, items } : null;
  }

  const items = ensureStringArray(rawItems);
  if (items.length === 0) return null;

  const matchType = typeof rawMatchType === 'string' && rawMatchType.trim() ? rawMatchType : null;
  return { title: matchType ? `${title} (${formatMediaPlanDisplayString(matchType)})` : title, items };
};

const isScreamingSnakeCase = (val: string): boolean => /^[A-Z][A-Z0-9_]*$/.test(val);

const formatScreamingSnakeToken = (val: string, prefix?: string): string => {
  const trimmed = val.trim();
  if (!trimmed || !isScreamingSnakeCase(trimmed)) return trimmed;

  let rest = trimmed;
  if (prefix && rest.startsWith(prefix)) {
    rest = rest.slice(prefix.length);
  }

  return rest
    .split('_')
    .filter(Boolean)
    .map(word => word.charAt(0) + word.slice(1).toLowerCase())
    .join(' ');
};

const formatDeviceDisplayValue = (val: string): string => formatScreamingSnakeToken(val, 'DEVICE_TYPE_');

const formatGenderDisplayValue = (val: string): string => formatScreamingSnakeToken(val, 'GENDER_');

const ensureFormattedDeviceArray = (value: unknown): string[] => ensureStringArray(value).map(formatDeviceDisplayValue);

const ensureFormattedGenderArray = (value: unknown): string[] => ensureStringArray(value).map(formatGenderDisplayValue);

// Convert camelCase key names (e.g. "mobileEnvironment") into readable titles.
const camelCaseToReadable = (str: string): string =>
  str
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, match => match.toUpperCase())
    .trim();

// For Amazon DSP, fix targetingDevices array of objects
const extractKeyedGroups = (value: unknown): KeyedTargetingGroup[] => {
  if (!Array.isArray(value) || value.length === 0) return [];
  const isObjectArray = value.every(item => item != null && typeof item === 'object' && !Array.isArray(item));
  if (!isObjectArray) return [];

  const subKeys = Array.from(new Set(value.flatMap((item: any) => Object.keys(item))));

  return subKeys.reduce<KeyedTargetingGroup[]>((acc, subKey) => {
    const values = Array.from(
      new Set(value.map((item: any) => item?.[subKey]).filter((v: any) => v !== undefined && v !== null && v !== '')),
    ) as string[];

    if (values.length > 0) {
      acc.push({ label: camelCaseToReadable(subKey), values });
    }
    return acc;
  }, []);
};

const ensureYoutubeItems = (value: unknown): YoutubeTargetingItem[] => {
  if (!Array.isArray(value)) return [];
  return value.reduce<YoutubeTargetingItem[]>((acc, item: any) => {
    if (item && typeof item === 'object' && typeof item.url === 'string' && item.url.trim()) {
      acc.push({ url: item.url, label: typeof item.label === 'string' && item.label.trim() ? item.label : item.url });
    }
    return acc;
  }, []);
};

const GEOLOCATION_DSP_KEYS = [
  'geolocations',
  'geoTargets',
  'targetingGeo',
  'locationIds',
  'geoRegionTargetingOptionIds',
];

const normalizeGeolocations = (value: unknown): unknown[] => {
  if (value == null) return [];
  if (Array.isArray(value)) return value;
  if (typeof value === 'object') return [value];
  if (typeof value === 'string' && value.trim()) return [value];
  return [];
};

export const extractAdTargetingData = (adItemData: any): AdTargetingSectionData | null => {
  if (!adItemData) return null;

  const translations: DspTranslation[] = adItemData.dspTranslations ?? [];

  const rawCategories = findFirstDspValue(translations, ['categories', 'pageCategories', 'interests']) ?? [];
  const rawGenericKeywords = findDspValue(translations, 'keywords');
  const rawGenericMatchType = findDspValue(translations, 'matchType');
  const rawSearchKeywords = findDspValue(translations, 'searchKeywords');
  const rawSearchMatchType = findDspValue(translations, 'searchMatchType');
  const rawNegativeKeywords = findDspValue(translations, 'negativeKeywords');
  const rawNegativeMatchType = findDspValue(translations, 'negativeMatchType');
  const rawGeolocations = normalizeGeolocations(findFirstDspValue(translations, GEOLOCATION_DSP_KEYS));
  const rawGeoPrimary = findFirstDspValue(translations, ['targetingPrimaryCountry']);
  const rawDevices =
    findFirstDspValue(translations, [
      'devices',
      'deviceType',
      'targetingDeviceTypes',
      'lineItemTargetingDeviceTypes',
      'targetingDeviceType',
      'targetingDevices',
    ]) ?? [];
  const rawPlatforms = findFirstDspValue(translations, ['platforms']) ?? [];
  const rawPlacements = findFirstDspValue(translations, ['placements', 'placementTypes']) ?? [];
  const rawGenders =
    findFirstDspValue(translations, [
      'genders',
      'gender',
      'targetingGender',
      'targetingGenders',
      'lineItemTargetingGenders',
    ]) ?? [];
  const rawOperatingSystems = findFirstDspValue(translations, ['operatingSystems', 'mobileOS']) ?? [];
  const rawAgeGroups = findFirstDspValue(translations, ['ageGroups']) ?? [];
  const rawCohorts = findFirstDspValue(translations, ['cohorts', 'firstPartyCohorts']) ?? [];
  const rawThirdPartyAudiences =
    findFirstDspValue(translations, THIRD_PARTY_AUDIENCE_DSP_KEYS) ??
    translations.find(
      translation =>
        translation.type === 'TARGETING' &&
        /third.?party.*audience|audience.*third.?party/i.test(translation.key ?? ''),
    )?.value ??
    null;
  const ageMin = parseAge(findFirstDspValue(translations, ['ageMin', 'minAge', 'targetingMinAge']));
  const ageMax = parseAge(findFirstDspValue(translations, ['ageMax', 'maxAge', 'targetingMaxAge']));
  const rawAgeTargets = findFirstDspValue(translations, ['ageTargets', 'lineItemTargetingAgeRanges']);
  const rawTargetingYoutubeChannel = findFirstDspValue(translations, ['targetingYoutubeChannel']);
  const rawTargetingYoutubeVideo = findFirstDspValue(translations, ['targetingYoutubeVideo']);

  let geoLocations: string[];
  if (rawGeolocations.length > 0) {
    geoLocations = rawGeolocations.map((geo: any) => (typeof geo === 'string' ? geo : formatGeoLocation(geo)));
  } else if ((adItemData.geoLocation ?? []).length > 0) {
    geoLocations = (adItemData.geoLocation ?? []).map((geo: any) => formatGeoLocation(geo));
  } else if (typeof rawGeoPrimary === 'string' && rawGeoPrimary.trim()) {
    geoLocations = [rawGeoPrimary];
  } else {
    geoLocations = [];
  }

  const cohorts: CohortItem[] = Array.isArray(rawCohorts)
    ? rawCohorts.reduce<CohortItem[]>((acc, c: any) => {
        if (typeof c === 'object' && c) {
          const name = c.name ?? c.cohortName ?? c.displayName ?? c.label;
          if (name) acc.push({ id: c.id ?? c.audiexCohortId, name: String(name) });
        }
        return acc;
      }, [])
    : [];

  const thirdPartyAudiences = parseAudienceDisplayValues(rawThirdPartyAudiences);

  const ageRanges = rawAgeTargets != null ? ensureAgeRangeArray(rawAgeTargets) : buildAgeRanges(ageMin, ageMax);

  // rawDevices may be a flat string array (most DSPs) or an array of objects (e.g. Amazon's
  // targetingDevices: [{ deviceType, mobileEnvironment }]). Only one of devices/deviceGroups will be populated.
  const deviceGroups = extractKeyedGroups(rawDevices).map(group => ({
    ...group,
    values: group.values.map(formatDeviceDisplayValue),
  }));
  const devices = deviceGroups.length > 0 ? [] : ensureFormattedDeviceArray(rawDevices);

  const result: AdTargetingSectionData = {
    pageCategories: ensureStringArray(rawCategories),
    keywords: buildKeywordSection('Keywords', rawGenericKeywords, rawGenericMatchType),
    searchKeywords: buildKeywordSection('Search Keywords', rawSearchKeywords, rawSearchMatchType),
    negativeKeywords: buildKeywordSection('Negative Keywords', rawNegativeKeywords, rawNegativeMatchType),
    geoLocations: geoLocations.filter(Boolean),
    devices,
    deviceGroups,
    platforms: ensureStringArray(rawPlatforms),
    placements: ensureStringArray(rawPlacements),
    genders: ensureFormattedGenderArray(rawGenders),
    ageGroups: ensureStringArray(rawAgeGroups),
    ageRanges,
    operatingSystems: ensureStringArray(rawOperatingSystems),
    cohorts,
    thirdPartyAudiences,
    targetingYoutubeChannel: ensureYoutubeItems(rawTargetingYoutubeChannel),
    targetingYoutubeVideo: ensureYoutubeItems(rawTargetingYoutubeVideo),
  };

  if (!hasAnySectionData(result)) return null;

  return result;
};

export const hasAnySectionData = (data: AdTargetingSectionData): boolean =>
  data.pageCategories.length > 0 ||
  data.keywords !== null ||
  data.searchKeywords !== null ||
  data.negativeKeywords !== null ||
  data.geoLocations.length > 0 ||
  data.devices.length > 0 ||
  data.deviceGroups.length > 0 ||
  data.platforms.length > 0 ||
  data.placements.length > 0 ||
  data.genders.length > 0 ||
  data.ageGroups.length > 0 ||
  data.ageRanges.length > 0 ||
  data.operatingSystems.length > 0 ||
  data.cohorts.length > 0 ||
  data.thirdPartyAudiences.length > 0 ||
  data.targetingYoutubeChannel.length > 0 ||
  data.targetingYoutubeVideo.length > 0;
