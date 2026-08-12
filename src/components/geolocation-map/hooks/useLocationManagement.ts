import { useCallback, useEffect } from 'react';
import { LocationData, MapRefs } from '../types';
import { MARKER_CONFIG, MARKER_ICONS, SHAPE_STYLES, DEFAULT_LOCATION_ZOOM, PHOTON_API_URL, SEARCH_LIMIT, NORTH_AMERICA_BBOX } from '../constants';
import { buildLocationPopupContent, createBounds, validateGeometry, buildGeolocationSearchQuery, isValidMapCoordinate } from '../utils';
import { fetchTerritoryPolygon, shouldShowTerritory } from '../utils/territoryUtils';

const resolveLocationCoordinates = async (location: LocationData): Promise<LocationData> => {
  if (isValidMapCoordinate(location.lat, location.lng)) {
    return location;
  }

  const query = buildGeolocationSearchQuery(location);
  if (!query) {
    return location;
  }

  try {
    const response = await fetch(
      `${PHOTON_API_URL}?q=${encodeURIComponent(query)}&limit=${SEARCH_LIMIT}&bbox=${NORTH_AMERICA_BBOX}`,
    );
    const data = await response.json();
    const feature = data.features?.[0];
    const coordinates = feature?.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return location;
    }

    const [lng, lat] = coordinates;
    if (!isValidMapCoordinate(lat, lng)) {
      return location;
    }

    return { ...location, lat, lng };
  } catch (error) {
    console.error('Error geocoding saved location:', error);
    return location;
  }
};

export const useLocationManagement = (
  mapRefs: MapRefs,
  selectedLocations: LocationData[],
  isMapLoading: boolean,
  isEditMode: boolean = false,
  onLocationUpdate?: (location: LocationData) => void,
) => {
  const addLocationToMap = useCallback(
    async (location: LocationData) => {
      try {
        if (!mapRefs.mapRef.current || !mapRefs.leafletRef.current) return;

        const resolvedLocation = await resolveLocationCoordinates(location);
        if (!isValidMapCoordinate(resolvedLocation.lat, resolvedLocation.lng)) return;

        const L = mapRefs.leafletRef.current;
        const layers: any[] = [];

        const marker = L.marker([resolvedLocation.lat, resolvedLocation.lng], {
          icon: L.icon({
            iconUrl: MARKER_ICONS.GREEN,
            shadowUrl: MARKER_ICONS.SHADOW,
            ...MARKER_CONFIG,
          }),
        });

        marker.addTo(mapRefs.mapRef.current);
        // Tooltip (shows on hover)
        marker.bindTooltip(buildLocationPopupContent(resolvedLocation), {
          direction: 'top', // position above the dot
          offset: [0, -30], // lift tooltip slightly
        });
        layers.push(marker);

        // Add shapes in priority order: geometryData > territoryGeometry > rangeInKms > territory fetch
        if (resolvedLocation.geometryData && validateGeometry(resolvedLocation.geometryData)) {
          const layer = L.geoJSON(resolvedLocation.geometryData, {
            style: SHAPE_STYLES.SAVED,
          });
          layer.addTo(mapRefs.mapRef.current);
          layers.push(layer);
        } else if (resolvedLocation.territoryGeometry && validateGeometry(resolvedLocation.territoryGeometry)) {
          const layer = L.geoJSON(resolvedLocation.territoryGeometry, {
            style: SHAPE_STYLES.SAVED,
          });
          layer.addTo(mapRefs.mapRef.current);
          layers.push(layer);
        } else if (resolvedLocation.rangeInKms) {
          const circle = L.circle([resolvedLocation.lat, resolvedLocation.lng], {
            radius: resolvedLocation.rangeInKms * 1000,
            ...SHAPE_STYLES.SAVED,
          });
          circle.addTo(mapRefs.mapRef.current);
          layers.push(circle);
        } else if (shouldShowTerritory(resolvedLocation, isEditMode)) {
          // Fetch territory polygon for edit mode when rangeInKms is null
          if (!resolvedLocation.isLoadingTerritory) {
            // Mark as loading and update parent
            const updatedLocation = { ...resolvedLocation, isLoadingTerritory: true };
            onLocationUpdate?.(updatedLocation);

            try {
              const territoryGeometry = await fetchTerritoryPolygon(
                resolvedLocation.city || '',
                resolvedLocation.state,
                resolvedLocation.country,
              );

              if (territoryGeometry && validateGeometry(territoryGeometry)) {
                const layer = L.geoJSON(territoryGeometry, {
                  style: { ...SHAPE_STYLES.SAVED, color: '#ff6b35', fillColor: '#ff6b35' },
                });
                layer.addTo(mapRefs.mapRef.current);
                layers.push(layer);

                // Update location with territory data
                const finalLocation = {
                  ...resolvedLocation,
                  territoryGeometry,
                  isLoadingTerritory: false,
                };
                onLocationUpdate?.(finalLocation);
              } else {
                // No usable polygon boundary (missing, or Nominatim returned a non-polygon geometry
                // like a Point) — fall back to just the marker rather than letting L.geoJSON render
                // a stray default-icon marker for the point.
                onLocationUpdate?.({ ...resolvedLocation, isLoadingTerritory: false });
              }
            } catch (error) {
              console.error('Error fetching territory:', error);
              onLocationUpdate?.({ ...resolvedLocation, isLoadingTerritory: false });
            }
          }
        }

        mapRefs.existingLayersRef.current.push(...layers);
      } catch (error) {
        console.error('Error adding location to map:', error);
      }
    },
    [mapRefs, isEditMode, onLocationUpdate],
  );

  useEffect(() => {
    if (!mapRefs.mapRef.current || isMapLoading || !mapRefs.leafletRef.current) return;

    const addLocations = async () => {
      // Clean up existing layers first
      if (mapRefs.existingLayersRef.current.length > 0) {
        mapRefs.existingLayersRef.current.forEach(layer => {
          try {
            mapRefs.mapRef.current?.removeLayer(layer);
          } catch (_e) {}
        });
        mapRefs.existingLayersRef.current = [];
      }

      // Add all selected locations
      if (selectedLocations.length > 0) {
        for (const location of selectedLocations) {
          await addLocationToMap(location);
        }

        // Only auto-fit bounds if not actively editing/drawing a new location
        // Check both marker and layer refs, and the isApplyingShape flag to prevent
        // interrupting the user's current drawing or editing operation
        const isActivelyEditing =
          mapRefs.currentMarkerRef.current || mapRefs.currentLayerRef.current || mapRefs.isApplyingShapeRef.current;

        if (!isActivelyEditing) {
          const L = mapRefs.leafletRef.current;
          const resolvedLocations = await Promise.all(selectedLocations.map(resolveLocationCoordinates));
          const mappableLocations = resolvedLocations.filter(loc => isValidMapCoordinate(loc.lat, loc.lng));
          if (mappableLocations.length === 0) return;

          const bounds = createBounds(L, mappableLocations);
          mapRefs?.mapRef?.current?.fitBounds(bounds, { padding: [50, 50], maxZoom: DEFAULT_LOCATION_ZOOM });
        }
      }
    };

    addLocations();
  }, [selectedLocations, isMapLoading, addLocationToMap, mapRefs]);

  const focusOnLocation = useCallback(
    async (locationId: string) => {
      if (!mapRefs.mapRef.current) return;

      const location = selectedLocations.find(loc => loc.id === locationId);
      if (!location) return;

      const resolvedLocation = await resolveLocationCoordinates(location);
      if (!isValidMapCoordinate(resolvedLocation.lat, resolvedLocation.lng)) return;

      mapRefs.mapRef.current.setView([resolvedLocation.lat, resolvedLocation.lng], DEFAULT_LOCATION_ZOOM, {
        animate: true,
        duration: 0.5,
      });

      // Find and open the marker popup if it exists
      const marker = mapRefs.existingLayersRef.current.find(
        layer =>
          layer.getLatLng &&
          Math.abs(layer.getLatLng().lat - resolvedLocation.lat) < 0.0001 &&
          Math.abs(layer.getLatLng().lng - resolvedLocation.lng) < 0.0001,
      );

      if (marker && marker.openPopup) {
        setTimeout(() => {
          marker.openPopup();
        }, 300);
      }
    },
    [mapRefs, selectedLocations],
  );

  return { addLocationToMap, focusOnLocation };
};
