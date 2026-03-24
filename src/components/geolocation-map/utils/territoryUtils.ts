import type { Polygon, MultiPolygon } from 'geojson';

interface NominatimResponse {
  place_id: number;
  osm_type: string;
  osm_id: number;
  display_name: string;
  lat: string;
  lon: string;
  geojson?: Polygon | MultiPolygon;
}

const territoryCache = new Map<string, Polygon | MultiPolygon | null>();

export const fetchTerritoryPolygon = async (
  city: string,
  state?: string,
  country?: string,
): Promise<Polygon | MultiPolygon | null> => {
  const cacheKey = `${city}-${state}-${country}`;

  if (territoryCache.has(cacheKey)) {
    return territoryCache.get(cacheKey)!;
  }

  try {
    const searchQuery = [city, state, country].filter(Boolean).join(', ');
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      searchQuery,
    )}&polygon_geojson=1&addressdetails=1&limit=1`;

    const response = await fetch(url, {
      headers: {
        'User-Agent': 'GeolocationMap/1.0',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data: NominatimResponse[] = await response.json();

    if (!data.length || !data[0].geojson) {
      territoryCache.set(cacheKey, null);
      return null;
    }

    const territory = data[0].geojson;
    territoryCache.set(cacheKey, territory);
    return territory;
  } catch (error) {
    console.error('Error fetching territory polygon:', error);
    territoryCache.set(cacheKey, null);
    return null;
  }
};

export const shouldShowTerritory = (
  location: { rangeInKms?: number | null; geometryData?: Polygon | MultiPolygon },
  isEditMode: boolean = false,
): boolean => {
  // If geometryData exists, use it (highest priority)
  if (location.geometryData) return false;

  // If rangeInKms exists and is not null, show circle
  if (location.rangeInKms !== null && location.rangeInKms !== undefined) return false;

  // If in edit mode and rangeInKms is null, show territory
  if (isEditMode && location.rangeInKms === null) return true;

  return false;
};
