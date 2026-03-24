import type { Polygon, MultiPolygon } from 'geojson';

export interface LocationData {
  id: string;
  lat: number;
  lng: number;
  country: string;
  state?: string;
  city?: string;
  rangeInKms?: number | null;
  address?: string;
  geometryData?: Polygon | MultiPolygon;
  territoryGeometry?: Polygon | MultiPolygon;
  isLoadingTerritory?: boolean;
}

export interface PlaceFeature {
  geometry: {
    coordinates: [number, number];
  };
  properties: {
    name?: string;
    city?: string;
    state?: string;
    country?: string;
    countrycode?: string;
    osm_id?: number;
    osm_type?: string;
    osm_key?: string;
    osm_value?: string;
    extent?: [number, number, number, number];
    country_code?: string;
    district?: string;
  };
}

export interface EnhancedGeolocationMapProps {
  selectedLocations: LocationData[];
  onLocationSelect?: (location: LocationData) => void;
  onLocationRemove?: (locationId: string) => void;
  onLocationUpdate?: (location: LocationData) => void;
  height?: string;
  isReadOnly?: boolean;
  isEditMode?: boolean;
}

export type AreaType = 'circle' | 'territory';

export interface RadiusOption {
  label: string;
  value: string;
}

export interface MapState {
  searchQuery: string;
  searchResults: PlaceFeature[];
  showResults: boolean;
  isSearching: boolean;
  currentPlace: PlaceFeature | null;
  currentGeometry: Polygon | MultiPolygon | null;
  selectedLocationText: string;
  areaType: AreaType;
  selectedRadius: string;
  isMapLoading: boolean;
  error: string | null;
  mapKey: number;
  isLoadingTerritory: boolean;
  territoryError: string | null;
  showConfirmDialog: boolean;
}

export interface MapRefs {
  mapRef: React.MutableRefObject<any>;
  mapContainerRef: React.MutableRefObject<HTMLDivElement | null>;
  searchTimeoutRef: React.MutableRefObject<NodeJS.Timeout | null>;
  currentMarkerRef: React.MutableRefObject<any>;
  currentLayerRef: React.MutableRefObject<any>;
  leafletRef: React.MutableRefObject<any>;
  existingLayersRef: React.MutableRefObject<any[]>;
  isApplyingShapeRef: React.MutableRefObject<boolean>;
}
