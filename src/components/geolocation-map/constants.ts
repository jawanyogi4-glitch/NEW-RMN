import { RadiusOption } from './types';

export const RADIUS_OPTIONS: RadiusOption[] = [
  { label: '1 KM', value: '1' },
  { label: '5 KM', value: '5' },
  { label: '10 KM', value: '10' },
  { label: '12 KM', value: '12' },
  { label: '25 KM', value: '25' },
  { label: '50 KM', value: '50' },
];

// Center map on North America (between US and Canada)
export const DEFAULT_MAP_CENTER: [number, number] = [45.0, -100.0];
export const DEFAULT_MAP_ZOOM = 4;
export const DEFAULT_LOCATION_ZOOM = 8;

export const SEARCH_DEBOUNCE_MS = 300;
export const SEARCH_LIMIT = 5;

export const PHOTON_API_URL = 'https://photon.komoot.io/api/';
export const NOMINATIM_API_URL = 'https://nominatim.openstreetmap.org/search';

export const NORTH_AMERICA_BBOX = '-170,25,-50,72';

export const MARKER_ICONS = {
  BLUE: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-blue.png',
  GREEN: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  SHADOW: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
};

export const MARKER_CONFIG = {
  iconSize: [25, 41] as [number, number],
  iconAnchor: [12, 41] as [number, number],
  popupAnchor: [1, -34] as [number, number],
  shadowSize: [41, 41] as [number, number],
};

export const TILE_LAYER_CONFIG = {
  url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution: '© OpenStreetMap contributors',
  maxZoom: 19,
  subdomains: ['a', 'b', 'c'],
  crossOrigin: true,
};

export const SHAPE_STYLES = {
  CURRENT: {
    color: '#3B82F6',
    weight: 2,
    fillColor: '#3B82F6',
    fillOpacity: 0.2,
  },
  SAVED: {
    color: '#10B981',
    weight: 2,
    fillColor: '#10B981',
    fillOpacity: 0.2,
  },
};

export const PLACE_ICONS: Record<string, string> = {
  city: '🏙️',
  town: '🏘️',
  village: '🏡',
  country: '🌍',
  state: '📍',
  region: '🗺️',
};

export const DEFAULT_PLACE_ICON = '📍';
