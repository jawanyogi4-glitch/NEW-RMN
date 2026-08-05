import { useCallback, useEffect } from 'react';
import { LocationData, MapRefs } from '../types';
import { MARKER_CONFIG, MARKER_ICONS, SHAPE_STYLES, DEFAULT_LOCATION_ZOOM } from '../constants';
import { buildLocationPopupContent, createBounds, validateGeometry } from '../utils';
import { fetchTerritoryPolygon, shouldShowTerritory } from '../utils/territoryUtils';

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

        const L = mapRefs.leafletRef.current;
        const layers: any[] = [];

        const marker = L.marker([location.lat, location.lng], {
          icon: L.icon({
            iconUrl: MARKER_ICONS.GREEN,
            shadowUrl: MARKER_ICONS.SHADOW,
            ...MARKER_CONFIG,
          }),
        });

        marker.addTo(mapRefs.mapRef.current);
        // Tooltip (shows on hover)
        marker.bindTooltip(buildLocationPopupContent(location), {
          direction: 'top', // position above the dot
          offset: [0, -30], // lift tooltip slightly
        });
        layers.push(marker);

        // Add shapes in priority order: geometryData > territoryGeometry > rangeInKms > territory fetch
        if (location.geometryData && validateGeometry(location.geometryData)) {
          const layer = L.geoJSON(location.geometryData, {
            style: SHAPE_STYLES.SAVED,
          });
          layer.addTo(mapRefs.mapRef.current);
          layers.push(layer);
        } else if (location.territoryGeometry && validateGeometry(location.territoryGeometry)) {
          const layer = L.geoJSON(location.territoryGeometry, {
            style: SHAPE_STYLES.SAVED,
          });
          layer.addTo(mapRefs.mapRef.current);
          layers.push(layer);
        } else if (location.rangeInKms) {
          const circle = L.circle([location.lat, location.lng], {
            radius: location.rangeInKms * 1000,
            ...SHAPE_STYLES.SAVED,
          });
          circle.addTo(mapRefs.mapRef.current);
          layers.push(circle);
        } else if (shouldShowTerritory(location, isEditMode)) {
          // Fetch territory polygon for edit mode when rangeInKms is null
          if (!location.isLoadingTerritory) {
            // Mark as loading and update parent
            const updatedLocation = { ...location, isLoadingTerritory: true };
            onLocationUpdate?.(updatedLocation);

            try {
              const territoryGeometry = await fetchTerritoryPolygon(
                location.city || '',
                location.state,
                location.country,
              );

              if (territoryGeometry && validateGeometry(territoryGeometry)) {
                const layer = L.geoJSON(territoryGeometry, {
                  style: { ...SHAPE_STYLES.SAVED, color: '#ff6b35', fillColor: '#ff6b35' },
                });
                layer.addTo(mapRefs.mapRef.current);
                layers.push(layer);

                // Update location with territory data
                const finalLocation = {
                  ...location,
                  territoryGeometry,
                  isLoadingTerritory: false,
                };
                onLocationUpdate?.(finalLocation);
              } else {
                // No usable polygon boundary (missing, or Nominatim returned a non-polygon geometry
                // like a Point) — fall back to just the marker rather than letting L.geoJSON render
                // a stray default-icon marker for the point.
                onLocationUpdate?.({ ...location, isLoadingTerritory: false });
              }
            } catch (error) {
              console.error('Error fetching territory:', error);
              onLocationUpdate?.({ ...location, isLoadingTerritory: false });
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
          const bounds = createBounds(L, selectedLocations);
          mapRefs?.mapRef?.current?.fitBounds(bounds, { padding: [50, 50], maxZoom: DEFAULT_LOCATION_ZOOM });
        }
      }
    };

    addLocations();
  }, [selectedLocations, isMapLoading, addLocationToMap, mapRefs]);

  const focusOnLocation = useCallback(
    (locationId: string) => {
      if (!mapRefs.mapRef.current) return;

      const location = selectedLocations.find(loc => loc.id === locationId);
      if (!location) return;

      mapRefs.mapRef.current.setView([location.lat, location.lng], DEFAULT_LOCATION_ZOOM, {
        animate: true,
        duration: 0.5,
      });

      // Find and open the marker popup if it exists
      const marker = mapRefs.existingLayersRef.current.find(
        layer =>
          layer.getLatLng &&
          Math.abs(layer.getLatLng().lat - location.lat) < 0.0001 &&
          Math.abs(layer.getLatLng().lng - location.lng) < 0.0001,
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
