import { PlaceFeature } from './types';
import { PLACE_ICONS, DEFAULT_PLACE_ICON } from './constants';

/** Joins city/state/country and drops consecutive duplicate segments (e.g. New York, New York, US). */
export const formatLocationHierarchy = (location: {
  city?: string | null;
  state?: string | null;
  country?: string | null;
}): string => {
  const parts: string[] = [];
  [location.city, location.state, location.country].forEach(part => {
    const trimmed = part?.trim();
    if (!trimmed) return;
    if (parts.length > 0 && parts[parts.length - 1].toLowerCase() === trimmed.toLowerCase()) return;
    parts.push(trimmed);
  });
  return parts.join(', ');
};

export const formatAddress = (properties: PlaceFeature['properties']): string => {
  return (
    formatLocationHierarchy({
      city: properties.city,
      state: properties.state,
      country: properties.country,
    }) ||
    properties.osm_value ||
    ''
  );
};

export const getPlaceIcon = (type: string): string => {
  return PLACE_ICONS[type] || DEFAULT_PLACE_ICON;
};

export const generateLocationId = (): string => {
  return `${Date.now()}-${Math.random()}`;
};

export const buildLocationPopupContent = (location: {
  city?: string;
  state?: string;
  country?: string;
}): string => {
  return `
    <div>
      <strong>${location.city || 'Unknown'}</strong><br>
      ${location.state ? `${location.state}, ` : ''}${location.country || ''}
    </div>
  `;
};

export const buildTerritorySearchQuery = (properties: PlaceFeature['properties']): string => {
  return (
    properties.name ||
    [properties.city, properties.state, properties.country]
      .filter(Boolean)
      .join(', ')
  );
};

export const createBounds = (leaflet: any, locations: Array<{ lat: number; lng: number }>) => {
  return leaflet.latLngBounds(locations.map(loc => [loc.lat, loc.lng]));
};

export const validateGeometry = (geometry: any): boolean => {
  return geometry && (geometry.type === 'Polygon' || geometry.type === 'MultiPolygon');
};

export const buildGeolocationSearchQuery = (location: {
  city?: string;
  state?: string;
  country?: string;
}): string => formatLocationHierarchy(location);

export const isValidMapCoordinate = (lat?: number, lng?: number): boolean =>
  typeof lat === 'number' &&
  typeof lng === 'number' &&
  Number.isFinite(lat) &&
  Number.isFinite(lng) &&
  !(lat === 0 && lng === 0);