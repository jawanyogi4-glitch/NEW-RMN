import { useEffect, useState } from 'react';
import logger from '@/common/logger';
import { MapRefs } from '../types';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM, TILE_LAYER_CONFIG } from '../constants';

export const useMapInitialization = (mapRefs: MapRefs, isReadOnly: boolean, mapKey: number) => {
  const [isMapLoading, setIsMapLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    let map: any = null;
    let resizeObserver: ResizeObserver | null = null;

    const initMap = async () => {
      if (!mounted || !mapRefs.mapContainerRef.current) return;

      try {
        setIsMapLoading(true);
        setError(null);

        const container = mapRefs.mapContainerRef.current;

        if ((container as any)._leaflet_id) {
          logger.warn('Removing existing Leaflet ID from container');
          delete (container as any)._leaflet_id;
        }

        container.innerHTML = '';
        container.className = '';

        if (!mapRefs.leafletRef.current) {
          const leafletModule = await import('leaflet');
          mapRefs.leafletRef.current = leafletModule.default;
        }

        const L = mapRefs.leafletRef.current;

        await new Promise(resolve => setTimeout(resolve, 50));

        if (!mounted) return;

        map = L.map(container, {
          preferCanvas: false,
          zoomControl: false,
          attributionControl: true,
          minZoom: 2,
          maxBounds: [
            [-90, -180],
            [90, 180],
          ],
          maxBoundsViscosity: 1.0,
        }).setView(DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM);

        if (!isReadOnly) {
          L.control.zoom({ position: 'bottomright' }).addTo(map);
        }

        mapRefs.mapRef.current = map;

        L.tileLayer(TILE_LAYER_CONFIG.url, {
          ...TILE_LAYER_CONFIG,
          noWrap: true,
          bounds: [
            [-90, -180],
            [90, 180],
          ],
        }).addTo(map);

        resizeObserver = new ResizeObserver(() => {
          map?.invalidateSize();
        });
        resizeObserver.observe(container);

        if (mounted) {
          setIsMapLoading(false);
        }
      } catch (err) {
        console.error('Map initialization error:', err);
        if (mounted) {
          setError(`Failed to initialize map: ${err instanceof Error ? err.message : String(err)}`);
          setIsMapLoading(false);
        }
      }
    };

    initMap();

    return () => {
      mounted = false;

      if (resizeObserver) {
        resizeObserver.disconnect();
      }

      if (mapRefs.currentMarkerRef.current && map) {
        try {
          map.removeLayer(mapRefs.currentMarkerRef.current);
        } catch (_e) {}
        mapRefs.currentMarkerRef.current = null;
      }

      if (mapRefs.currentLayerRef.current && map) {
        try {
          map.removeLayer(mapRefs.currentLayerRef.current);
        } catch (_e) {}
        mapRefs.currentLayerRef.current = null;
      }

      if (mapRefs.existingLayersRef.current.length > 0 && map) {
        mapRefs.existingLayersRef.current.forEach(layer => {
          try {
            map.removeLayer(layer);
          } catch (_e) {}
        });
        mapRefs.existingLayersRef.current = [];
      }

      if (map) {
        try {
          map.off();
          map.remove();
        } catch (e) {
          logger.warn('Error during map cleanup:', e);
        }
        mapRefs.mapRef.current = null;
      }

      if (mapRefs.mapContainerRef.current) {
        const container = mapRefs.mapContainerRef.current;
        if ((container as any)._leaflet_id) {
          delete (container as any)._leaflet_id;
        }
        container.innerHTML = '';
      }
    };
  }, [isReadOnly, mapKey]);

  return { isMapLoading, error };
};
