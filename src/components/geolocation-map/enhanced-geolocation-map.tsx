'use client';

import React, { useState, useRef, useMemo } from 'react';
import { Button, Typography } from 'shyftlabs-dsl';
import 'leaflet/dist/leaflet.css';
import styles from './geolocation-map.module.scss';

import { EnhancedGeolocationMapProps, PlaceFeature, AreaType, MapRefs, LocationData } from './types';
import { generateLocationId, buildGeolocationSearchQuery } from './utils';
import { useMapInitialization } from './hooks/useMapInitialization';
import { useLocationManagement } from './hooks/useLocationManagement';
import { useSearch } from './hooks/useSearch';
import { useShapeApplication } from './hooks/useShapeApplication';

import { MapContainer } from './components/map-container.component';
import { LocationForm } from './components/location-form.component';
import { LocationsList } from './components/locations-list.component';
import { PHOTON_API_URL, SEARCH_LIMIT, NORTH_AMERICA_BBOX } from './constants';

const EnhancedGeolocationMap: React.FC<EnhancedGeolocationMapProps> = ({
  selectedLocations = [],
  onLocationSelect,
  onLocationRemove,
  onLocationUpdate,
  height = '500px',
  isReadOnly = false,
}) => {
  const [currentPlace, setCurrentPlace] = useState<PlaceFeature | null>(null);
  const [areaType, setAreaType] = useState<AreaType>('circle');
  const [selectedRadius, setSelectedRadius] = useState('1');
  const [mapKey, setMapKey] = useState(0);
  const [showAddLocation, setShowAddLocation] = useState(true);
  const [editLocationData, setEditLocationData] = useState<LocationData | undefined>();

  const mapRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const searchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const currentMarkerRef = useRef<any>(null);
  const currentLayerRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const existingLayersRef = useRef<any[]>([]);
  const isApplyingShapeRef = useRef(false);

  const mapRefs: MapRefs = useMemo(
    () => ({
      mapRef,
      mapContainerRef,
      searchTimeoutRef,
      currentMarkerRef,
      currentLayerRef,
      leafletRef,
      existingLayersRef,
      isApplyingShapeRef,
    }),
    [],
  );

  const { isMapLoading, error } = useMapInitialization(mapRefs, isReadOnly, mapKey);

  const { focusOnLocation } = useLocationManagement(mapRefs, selectedLocations, isMapLoading);

  const {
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
  } = useSearch(mapRefs);

  const {
    currentGeometry,
    isLoadingTerritory,
    territoryError,
    applyCurrentShape,
    setCurrentGeometry,
    setTerritoryError,
  } = useShapeApplication(mapRefs);

  const handleSelectPlace = async (feature: PlaceFeature) => {
    const place = await selectPlace(feature);
    if (place) {
      setCurrentPlace(place);
      setTerritoryError(null);

      // In edit mode, explicitly navigate to the location before applying shape
      if (editLocationData && mapRefs.mapRef.current) {
        const [lng, lat] = place.geometry.coordinates;
        mapRefs.mapRef.current.setView([lat, lng], 10, {
          animate: true,
          duration: 0.5,
        });
      }

      await applyCurrentShape(place, areaType, selectedRadius);
    }
  };

  const handleAreaTypeChange = async (value: string) => {
    const newAreaType = value as AreaType;
    setAreaType(newAreaType);
    setTerritoryError(null);

    if (currentPlace && mapRefs.mapRef.current) {
      await applyCurrentShape(currentPlace, newAreaType, selectedRadius);
    }
  };

  const handleRadiusChange = async (newRadius: string) => {
    setSelectedRadius(newRadius);

    if (currentPlace && areaType === 'circle' && mapRefs.mapRef.current) {
      await applyCurrentShape(currentPlace, 'circle', newRadius);
    }
  };

  const handleSaveLocation = () => {
    if (!currentPlace || !onLocationSelect) return;

    if (areaType === 'territory' && !currentGeometry) {
      setTerritoryError(
        'Cannot save: No territory boundaries available. Please switch to Circle mode or select a different location.',
      );
      return;
    }

    const [lng, lat] = currentPlace.geometry.coordinates;
    const newLocation = {
      id: editLocationData ? editLocationData.id : generateLocationId(),
      city: currentPlace.properties.city ? currentPlace.properties.city : currentPlace.properties?.name,
      state: currentPlace?.properties?.state ? currentPlace.properties.state : '',
      country: currentPlace.properties.countrycode || '',
      lat,
      lng,
      rangeInKms: areaType === 'circle' ? parseInt(selectedRadius) : undefined,
      geometryData: areaType === 'territory' ? currentGeometry || undefined : undefined,
    };
    editLocationData ? onLocationUpdate?.(newLocation) : onLocationSelect(newLocation);
    handleClearLocation();
  };

  const handleClearLocation = () => {
    setEditLocationData(undefined);
    setSelectedRadius('1');
    setAreaType('circle');
    setShowAddLocation(false);
    setCurrentPlace(null);
    setSelectedLocationText('');
    setCurrentGeometry(null);
    setTerritoryError(null);
    clearSearch();
    handleRetryMapInitialization();

    if (mapRefs.currentMarkerRef.current && mapRefs.mapRef.current) {
      mapRefs.mapRef.current.removeLayer(mapRefs.currentMarkerRef.current);
      mapRefs.currentMarkerRef.current = null;
    }
    if (mapRefs.currentLayerRef.current && mapRefs.mapRef.current) {
      mapRefs.mapRef.current.removeLayer(mapRefs.currentLayerRef.current);
      mapRefs.currentLayerRef.current = null;
    }
  };

  const handleEnableEdit = async (location: any) => {
    try {
      setShowAddLocation(true);
      setEditLocationData(location);

      const searchQuery = buildGeolocationSearchQuery(location);

      const response = await fetch(
        `${PHOTON_API_URL}?q=${encodeURIComponent(searchQuery)}&limit=${SEARCH_LIMIT}&bbox=${NORTH_AMERICA_BBOX}`,
      );
      const data = await response.json();

      if (!data.features || data.features.length === 0) {
        console.error('No location found for:', location.city);
        return;
      }

      const feature = data.features[0];
      const newAreaType = location?.rangeInKms ? 'circle' : 'territory';
      const newRadius = location?.rangeInKms ? location?.rangeInKms?.toString() : '1';

      // Set all state values
      setAreaType(newAreaType);
      setSelectedRadius(newRadius);
      setSearchQuery(searchQuery);
      setSelectedLocationText(feature.properties.name || feature.properties.city || searchQuery);
      setCurrentPlace(feature);
      setTerritoryError(null);

      const place = await selectPlace(feature);
      if (!place) {
        console.error('Failed to select place on map');
        return;
      }

      await applyCurrentShape(feature, newAreaType, newRadius);
    } catch (error) {
      console.error('Error enabling edit:', error);
    }
  };

  const handleRetryMapInitialization = () => {
    setMapKey(k => k + 1);
  };
  const handleRemove = (e: string) => {
    onLocationRemove?.(e);
    handleRetryMapInitialization();
    selectedLocations.length === 1 && setShowAddLocation(true);
  };

  return (
    <div className={styles.enhancedMapContainer} aria-label="Geolocation targeting map">
      <MapContainer
        height={height}
        mapKey={mapKey}
        mapRefs={mapRefs}
        isMapLoading={isMapLoading}
        error={error}
        onRetryMapInitialization={handleRetryMapInitialization}
      />

      <div className={styles.sidebarSection}>
        <div className={styles.sidebarHeader}>
          <Typography variant="body-bold">Add Target Location</Typography>
          {!editLocationData && (
            <Button variant="primary" size="small" label="Add New Location" onClick={() => setShowAddLocation(true)} />
          )}
        </div>

        {showAddLocation && (
          <LocationForm
            currentPlace={currentPlace}
            selectedLocationText={selectedLocationText}
            areaType={areaType}
            selectedRadius={selectedRadius}
            currentGeometry={currentGeometry}
            isLoadingTerritory={isLoadingTerritory}
            territoryError={territoryError}
            searchQuery={searchQuery}
            showResults={showResults}
            isSearching={isSearching}
            searchResults={searchResults}
            isReadOnly={isReadOnly}
            isEditing={!!editLocationData}
            onSearchInput={handleSearchInput}
            onSelectPlace={handleSelectPlace}
            onAreaTypeChange={handleAreaTypeChange}
            onRadiusChange={handleRadiusChange}
            onSaveLocation={handleSaveLocation}
            onClearLocation={handleClearLocation}
            onClearSearch={clearSearch}
          />
        )}

        <LocationsList
          selectedLocations={selectedLocations}
          onLocationRemove={handleRemove}
          onLocationFocus={focusOnLocation}
          isReadOnly={isReadOnly}
          handleEnableEdit={handleEnableEdit}
          editLocationData={editLocationData}
        />
      </div>
    </div>
  );
};

export default EnhancedGeolocationMap;
