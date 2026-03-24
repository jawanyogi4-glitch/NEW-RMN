import { useCallback, useState, useRef } from 'react';
import type { Polygon, MultiPolygon } from 'geojson';
import { PlaceFeature, AreaType, MapRefs } from '../types';
import { NOMINATIM_API_URL, SHAPE_STYLES, DEFAULT_LOCATION_ZOOM } from '../constants';
import { buildTerritorySearchQuery, validateGeometry } from '../utils';

export const useShapeApplication = (mapRefs: MapRefs) => {
  const [currentGeometry, setCurrentGeometry] = useState<Polygon | MultiPolygon | null>(null);
  const [isLoadingTerritory, setIsLoadingTerritory] = useState(false);
  const [territoryError, setTerritoryError] = useState<string | null>(null);
  const isApplyingShapeRef = useRef(false);

  const applyCurrentShape = useCallback(
    async (
      currentPlace: PlaceFeature | null,
      areaType: AreaType,
      selectedRadius: string,
      forceAreaType?: AreaType,
      forceRadius?: string,
    ) => {
      if (!currentPlace || !mapRefs.mapRef.current || !mapRefs.leafletRef.current) return;

      if (isApplyingShapeRef.current) {
        return;
      }

      isApplyingShapeRef.current = true;

      try {
        const L = mapRefs.leafletRef.current;
        const [lng, lat] = currentPlace.geometry.coordinates;
        const effectiveAreaType = forceAreaType || areaType;
        const effectiveRadius = forceRadius || selectedRadius;

        // Always remove existing layer first
        if (mapRefs.currentLayerRef.current) {
          try {
            mapRefs.mapRef.current.removeLayer(mapRefs.currentLayerRef.current);
          } catch (_e) {}
          mapRefs.currentLayerRef.current = null;
        }

        if (effectiveAreaType === 'circle') {
          setTerritoryError(null);
          setCurrentGeometry(null);

          const radiusKm = parseInt(effectiveRadius);
          const circle = L?.circle([lat, lng], {
            radius: radiusKm * 1000,
            ...SHAPE_STYLES.CURRENT,
          });
          circle.addTo(mapRefs.mapRef.current);
          mapRefs.currentLayerRef.current = circle;

          // Fit bounds to the circle with padding and max zoom limit
          const bounds = circle.getBounds();
          mapRefs.mapRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: DEFAULT_LOCATION_ZOOM });
        } else {
          // Territory mode
          setIsLoadingTerritory(true);
          setTerritoryError(null);

          try {
            const searchQuery = buildTerritorySearchQuery(currentPlace.properties);

            const response = await fetch(
              `${NOMINATIM_API_URL}?q=${encodeURIComponent(searchQuery)}&format=json&polygon_geojson=1&limit=1`,
            );

            if (!response.ok) {
              throw new Error('Failed to fetch territory data');
            }

            const data = await response.json();

            if (!data || data.length === 0) {
              throw new Error('No territory data found for this location');
            }

            if (!data[0]?.geojson) {
              throw new Error('No polygon data available for this location. Try using Circle mode instead.');
            }

            const geometry = data[0].geojson;
            setCurrentGeometry(geometry);

            const layer = L.geoJSON(geometry, {
              style: SHAPE_STYLES.CURRENT,
            });
            layer.addTo(mapRefs.mapRef.current);
            mapRefs.currentLayerRef.current = layer;

            if (validateGeometry(geometry)) {
              mapRefs?.mapRef?.current.fitBounds(layer.getBounds(), { maxZoom: DEFAULT_LOCATION_ZOOM });
            }

            setTerritoryError(null);
          } catch (error) {
            console.error('Error fetching territory:', error);
            const errorMessage = error instanceof Error ? error.message : 'Failed to load territory boundaries';
            setTerritoryError(errorMessage);
            setCurrentGeometry(null);
          } finally {
            setIsLoadingTerritory(false);
          }
        }
      } finally {
        isApplyingShapeRef.current = false;
      }
    },
    [mapRefs],
  );

  return {
    currentGeometry,
    isLoadingTerritory,
    territoryError,
    applyCurrentShape,
    setCurrentGeometry,
    setTerritoryError,
  };
};
