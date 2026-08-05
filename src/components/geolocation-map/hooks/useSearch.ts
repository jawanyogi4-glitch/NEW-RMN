import { useState, useRef } from 'react';
import { PlaceFeature, MapRefs } from '../types';
import {
  PHOTON_API_URL,
  SEARCH_LIMIT,
  SEARCH_DEBOUNCE_MS,
  MARKER_ICONS,
  MARKER_CONFIG,
  NORTH_AMERICA_BBOX,
} from '../constants';
import { buildLocationPopupContent, formatAddress } from '../utils';

export const useSearch = (mapRefs: MapRefs) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PlaceFeature[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [selectedLocationText, setSelectedLocationText] = useState('');

  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const searchPlaces = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    setIsSearching(true);
    try {
      const response = await fetch(
        `${PHOTON_API_URL}?q=${encodeURIComponent(query)}&limit=${SEARCH_LIMIT}&bbox=${NORTH_AMERICA_BBOX}`,
      );
      const data = await response.json();
      setSearchResults(data.features || []);
      setShowResults(true);
    } catch (error) {
      console.error('Search error:', error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearchInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => searchPlaces(value), SEARCH_DEBOUNCE_MS);
  };

  const selectPlace = async (feature: PlaceFeature) => {
    if (!feature || !feature.properties) {
      console.error('Invalid feature data:', feature);
      return null;
    }

    setSelectedLocationText(feature.properties.name || formatAddress(feature.properties));
    setSearchQuery('');
    setShowResults(false);

    if (!mapRefs.mapRef.current || !mapRefs.leafletRef.current) {
      console.error('Map refs not ready');
      return null;
    }

    const L = mapRefs.leafletRef.current;
    const [lng, lat] = feature.geometry.coordinates;

    if (mapRefs.currentMarkerRef.current) {
      mapRefs.mapRef.current.removeLayer(mapRefs.currentMarkerRef.current);
    }

    const marker = L.marker([lat, lng], {
      icon: L.icon({
        iconUrl: MARKER_ICONS.BLUE,
        shadowUrl: MARKER_ICONS.SHADOW,
        ...MARKER_CONFIG,
      }),
    });

    marker.addTo(mapRefs.mapRef.current);
    marker.bindTooltip(buildLocationPopupContent(feature.properties), {
      direction: 'top',
      offset: [0, -30],
    });
    mapRefs.currentMarkerRef.current = marker;

    // Center on the location without changing zoom - zoom will be set by applyCurrentShape
    mapRefs.mapRef.current.panTo([lat, lng]);

    return feature;
  };

  const clearSearch = () => {
    setSearchQuery('');
    setSelectedLocationText('');
    setSearchResults([]);
    setShowResults(false);
  };

  return {
    searchQuery,
    searchResults,
    showResults,
    isSearching,
    selectedLocationText,
    handleSearchInput,
    selectPlace,
    clearSearch,
    setSelectedLocationText,
    setSearchQuery,
    setShowResults,
  };
};
