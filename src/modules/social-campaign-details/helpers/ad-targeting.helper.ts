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
  possibleKeys
    .flatMap(key => [geo[key], geo[key.toLowerCase()], geo[key.toUpperCase()]])
    .find(Boolean);

const formatGeoLocation = (geo: Record<string, any>): string => {
  if (geo.type && geo.value && typeof geo.value === 'string') {
    return geo.value;
  }
  const city = findGeoField(geo, POSSIBLE_CITY_KEYS);
  const state = findGeoField(geo, POSSIBLE_STATE_KEYS);
  const country = findGeoField(geo, POSSIBLE_COUNTRY_KEYS);
  return [city, state, country].filter(Boolean).join(', ');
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
  return val
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\s*Plus$/, '+');
};

const buildAgeRanges = (ageMin: number | string | null, ageMax: number | string | null): string[] => {
  if (ageMin == null && ageMax == null) return [];
  const minStr = ageMin != null ? formatAgeValue(ageMin) : null;
  const maxStr = ageMax != null ? formatAgeValue(ageMax) : null;
  if (minStr && maxStr) return [`${minStr} - ${maxStr}`];
  if (minStr) return [`${minStr}+`];
  return [`Up to ${maxStr}`];
};

const ensureStringArray = (value: unknown): string[] => {
  if (typeof value === 'string' && value.trim().length > 0) return [value];
  if (!Array.isArray(value)) return [];
  return value.filter((v): v is string => typeof v === 'string' && v.trim().length > 0);
};

export const extractAdTargetingData = (adItemData: any): AdTargetingSectionData | null => {
  if (!adItemData) return null;

  const translations: DspTranslation[] = adItemData.dspTranslations ?? [];

  const rawCategories = findFirstDspValue(translations, ['categories', 'pageCategories', 'interests']) ?? [];
  const rawKeywords = findFirstDspValue(translations, ['keywords']) ?? [];
  const rawGeolocations = findFirstDspValue(translations, ['geolocations', 'geoTargets']) ?? [];
  const rawGeoPrimary = findFirstDspValue(translations, ['targetingPrimaryCountry']);
  const rawDevices = findFirstDspValue(translations, ['devices', 'deviceType']) ?? [];
  const rawGenders = findFirstDspValue(translations, ['genders', 'gender', 'targetingGender']) ?? [];
  const rawOperatingSystems = findFirstDspValue(translations, ['operatingSystems', 'mobileOS']) ?? [];
  const rawCohorts = findFirstDspValue(translations, ['cohorts']) ?? [];
  const ageMin = parseAge(findFirstDspValue(translations, ['ageMin', 'minAge', 'targetingMinAge']));
  const ageMax = parseAge(findFirstDspValue(translations, ['ageMax', 'maxAge', 'targetingMaxAge']));
  const rawAgeTargets = findFirstDspValue(translations, ['ageTargets']);

  let geoLocations: string[];
  if (Array.isArray(rawGeolocations) && rawGeolocations.length > 0) {
    geoLocations = rawGeolocations.map((geo: any) =>
      typeof geo === 'string' ? geo : formatGeoLocation(geo),
    );
  } else if (typeof rawGeoPrimary === 'string' && rawGeoPrimary.trim()) {
    geoLocations = [rawGeoPrimary];
  } else {
    geoLocations = (adItemData.geoLocation ?? []).map((geo: any) => formatGeoLocation(geo));
  }

  const cohorts: CohortItem[] = Array.isArray(rawCohorts)
    ? rawCohorts.reduce<CohortItem[]>((acc, c: any) => {
        if (typeof c === 'object' && c?.name) acc.push({ id: c.id, name: c.name });
        return acc;
      }, [])
    : [];

  const ageRanges = Array.isArray(rawAgeTargets) && rawAgeTargets.length > 0
    ? ensureStringArray(rawAgeTargets)
    : buildAgeRanges(ageMin, ageMax);

  const result: AdTargetingSectionData = {
    pageCategories: ensureStringArray(rawCategories),
    keywords: ensureStringArray(rawKeywords),
    geoLocations: geoLocations.filter(Boolean),
    devices: ensureStringArray(rawDevices),
    genders: ensureStringArray(rawGenders),
    ageRanges,
    operatingSystems: ensureStringArray(rawOperatingSystems),
    cohorts,
  };

  if (!hasAnySectionData(result)) return null;

  return result;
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
