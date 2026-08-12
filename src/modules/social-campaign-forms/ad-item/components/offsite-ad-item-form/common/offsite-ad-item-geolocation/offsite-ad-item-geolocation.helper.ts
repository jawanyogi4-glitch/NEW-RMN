import { UnifiedGeographyInput } from 'types';
import { LocationData } from '@/components/geolocation-map';

export type OffsiteGeolocationFormValue = {
  id?: string;
  city: string;
  state: string;
  country: string;
  lat?: number;
  lng?: number;
  rangeInKms?: number | null;
  geometryData?: unknown;
};

const CITY_KEYS = ['city', 'adItem_city', 'adItem_geolocation_city'] as const;
const STATE_KEYS = ['state', 'adItem_state', 'adItem_geolocation_state'] as const;
const COUNTRY_KEYS = ['country', 'adItem_country', 'adItem_geolocation_country'] as const;

const pickField = (geo: Record<string, unknown>, keys: readonly string[]): string => {
  for (const key of keys) {
    const value = geo[key];
    if (typeof value === 'string' && value.trim()) return value;
  }
  return '';
};

export const normalizeOffsiteGeolocation = (geo: unknown): OffsiteGeolocationFormValue | null => {
  if (!geo || typeof geo !== 'object') return null;

  const record = geo as Record<string, unknown>;
  const city = pickField(record, CITY_KEYS);
  const state = pickField(record, STATE_KEYS);
  const country = pickField(record, COUNTRY_KEYS);

  if (!city && !state && !country) return null;

  const id =
    (typeof record.id === 'string' && record.id) ||
    (typeof record.locationId === 'string' && record.locationId) ||
    `${country}-${state}-${city}`;

  return {
    id,
    city,
    state,
    country,
    lat:
      typeof record.lat === 'number'
        ? record.lat
        : typeof record.latitude === 'number'
          ? record.latitude
          : undefined,
    lng:
      typeof record.lng === 'number'
        ? record.lng
        : typeof record.longitude === 'number'
          ? record.longitude
          : undefined,
    rangeInKms: typeof record.rangeInKms === 'number' ? record.rangeInKms : undefined,
    geometryData: record.geometryData,
  };
};

export const toOffsiteGeolocationFormValues = (value: unknown): OffsiteGeolocationFormValue[] => {
  if (!Array.isArray(value)) return [];
  return value.map(normalizeOffsiteGeolocation).filter((geo): geo is OffsiteGeolocationFormValue => geo != null);
};

export const getOffsiteGeolocationId = (geo: OffsiteGeolocationFormValue): string =>
  geo.id || `${geo.country}-${geo.state}-${geo.city}`;

export const toLocationDataList = (geolocations: OffsiteGeolocationFormValue[]): LocationData[] =>
  geolocations.map(geo => ({
    id: getOffsiteGeolocationId(geo),
    lat: geo.lat ?? Number.NaN,
    lng: geo.lng ?? Number.NaN,
    country: geo.country,
    state: geo.state,
    city: geo.city,
    rangeInKms: geo.rangeInKms,
    geometryData: geo.geometryData as any,
  }));

export const fromLocationData = (location: LocationData): OffsiteGeolocationFormValue => ({
  id: location.id,
  city: location.city ?? '',
  state: location.state ?? '',
  country: location.country,
  lat: location.lat,
  lng: location.lng,
  rangeInKms: location.rangeInKms,
  geometryData: location.geometryData,
});

export const toUnifiedGeographyInputs = (value: unknown): UnifiedGeographyInput[] =>
  toOffsiteGeolocationFormValues(value).map(geo => ({
    locationId: geo.id,
    lat: geo.lat,
    lng: geo.lng,
    country: geo.country === 'United States' ? 'US' : geo.country,
    state: geo.state || null,
    city: geo.city || null,
    rangeInKms: geo.geometryData ? null : geo.rangeInKms,
  }));
