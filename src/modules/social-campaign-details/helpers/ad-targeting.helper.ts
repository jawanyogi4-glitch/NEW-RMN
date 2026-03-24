export interface CohortItem {
  id?: number;
  name: string;
}

export interface AdTargetingSectionData {
  pageCategories: string[];
  keywords: string[];
  geoLocations: string[];
  devices: string[];
  genders: string[];
  ageRanges: string[];
  operatingSystems: string[];
  cohorts: CohortItem[];
}

interface DspTranslation {
  key: string;
  value: any;
}

const findDspValue = (translations: DspTranslation[], key: string) =>
  translations.find(t => t.key === key)?.value ?? null;

const POSSIBLE_CITY_KEYS = ['city', 'City', 'CITY'];
const POSSIBLE_STATE_KEYS = ['state', 'region', 'province', 'area', 'subdivision', 'admin_area'];
const POSSIBLE_COUNTRY_KEYS = [
  'country',
  'country_name',
  'countryName',
  'adItem_geolocation_country',
  'country_code',
  'countryCode',
];

const findGeoField = (geo: Record<string, any>, possibleKeys: string[]): string | undefined =>
  possibleKeys
    .flatMap(key => [geo[key], geo[key.toLowerCase()], geo[key.toUpperCase()]])
    .find(Boolean);

const formatGeoLocation = (geo: Record<string, any>): string => {
  const city = findGeoField(geo, POSSIBLE_CITY_KEYS);
  const state = findGeoField(geo, POSSIBLE_STATE_KEYS);
  const country = findGeoField(geo, POSSIBLE_COUNTRY_KEYS);
  return [city, state, country].filter(Boolean).join(', ');
};

const buildAgeRanges = (ageMin?: number | null, ageMax?: number | null): string[] => {
  if (ageMin == null && ageMax == null) return [];
  if (ageMin != null && ageMax != null) return [`${ageMin} - ${ageMax}`];
  if (ageMin != null) return [`${ageMin}+`];
  return [`Up to ${ageMax}`];
};

const ensureStringArray = (value: unknown): string[] => {
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
};

export const extractAdTargetingData = (adItemData: any): AdTargetingSectionData | null => {
  if (!adItemData?.dspTranslations) return null;

  const translations: DspTranslation[] = adItemData.dspTranslations ?? [];

  const rawCategories = findDspValue(translations, 'categories')
    ?? findDspValue(translations, 'pageCategories')
    ?? findDspValue(translations, 'interests')
    ?? [];
  const rawKeywords = findDspValue(translations, 'keywords') ?? [];
  const rawGeolocations = findDspValue(translations, 'geolocations') ?? [];
  const rawDevices = findDspValue(translations, 'devices') ?? [];
  const rawGenders = findDspValue(translations, 'genders') ?? [];
  const rawOperatingSystems = findDspValue(translations, 'operatingSystems') ?? [];
  const rawCohorts = findDspValue(translations, 'cohorts') ?? [];
  const ageMin = findDspValue(translations, 'ageMin');
  const ageMax = findDspValue(translations, 'ageMax');

  const geoLocations = Array.isArray(rawGeolocations) && rawGeolocations.length > 0
    ? rawGeolocations.map((geo: any) =>
        typeof geo === 'string' ? geo : formatGeoLocation(geo),
      )
    : (adItemData.geoLocation ?? []).map((geo: any) => formatGeoLocation(geo));

  const cohorts: CohortItem[] = Array.isArray(rawCohorts)
    ? rawCohorts.reduce<CohortItem[]>((acc, c: any) => {
        if (typeof c === 'object' && c?.name) acc.push({ id: c.id, name: c.name });
        return acc;
      }, [])
    : [];

  return {
    pageCategories: ensureStringArray(rawCategories),
    keywords: ensureStringArray(rawKeywords),
    geoLocations: geoLocations.filter(Boolean),
    devices: ensureStringArray(rawDevices),
    genders: ensureStringArray(rawGenders),
    ageRanges: buildAgeRanges(
      typeof ageMin === 'number' ? ageMin : null,
      typeof ageMax === 'number' ? ageMax : null,
    ),
    operatingSystems: ensureStringArray(rawOperatingSystems),
    cohorts,
  };
};

export const hasAnySectionData = (data: AdTargetingSectionData): boolean =>
  data.pageCategories.length > 0
  || data.keywords.length > 0
  || data.geoLocations.length > 0
  || data.devices.length > 0
  || data.genders.length > 0
  || data.ageRanges.length > 0
  || data.operatingSystems.length > 0
  || data.cohorts.length > 0;
