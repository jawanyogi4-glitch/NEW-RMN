import React, { useEffect, useRef, useState } from 'react';
import 'leaflet/dist/leaflet.css';
import { ButtonGroup, Typography, carterColors } from 'shyftlabs-dsl';
import { AdItemGeolocationInsights } from 'types';
import {
  getProgressWidth,
  getTopNStates,
  getTotalValue,
} from '@/modules/ad-item-details/helper/ad-item-insights.helper';
import { useMapInitialization } from '@/components/geolocation-map/hooks/useMapInitialization';
import { MapRefs } from '@/components/geolocation-map';
import { MapContainer } from '@/components/geolocation-map/components/map-container.component';
import { toTitleCase } from '../../utils';
import styles from './map-view-helper.module.scss';

const MapViewHelper = ({ insights }: { insights: AdItemGeolocationInsights[] }) => {
  const [toggleButton, setToggleButton] = useState<'totalImpressions' | 'totalClicks'>('totalImpressions');
  const mapRefs: MapRefs = {
    mapRef: useRef<any>(null),
    mapContainerRef: useRef<HTMLDivElement>(null),
    searchTimeoutRef: useRef<NodeJS.Timeout | null>(null),
    currentMarkerRef: useRef<any>(null),
    currentLayerRef: useRef<any>(null),
    leafletRef: useRef<any>(null),
    existingLayersRef: useRef<any[]>([]),
    isApplyingShapeRef: useRef(false),
  };
  const [mapKey, setMapKey] = useState(0);
  const { isMapLoading, error } = useMapInitialization(mapRefs, false, mapKey);
  useEffect(() => {
    if (!mapRefs.mapRef.current || !mapRefs.leafletRef.current || !insights?.length) return;
    const L = mapRefs.leafletRef.current;
    const map = mapRefs.mapRef.current;

    // Remove previous markers
    mapRefs.existingLayersRef.current.forEach(layer => {
      try {
        map.removeLayer(layer);
      } catch {}
    });
    mapRefs.existingLayersRef.current = [];

    insights.forEach((item) => {
      if (!item.latitude || !item.longitude) return;
      // To show pointer as circle
      const circle = L.circleMarker([item.latitude, item.longitude], {
        radius: 8,
        color: '#2563eb',
        fillColor: '#3b82f6',
        fillOpacity: 0.8,
        weight: 1,
      }).addTo(map);

      // Save in ref for cleanup
      mapRefs.existingLayersRef.current.push(circle);

      // Tooltip (shows on hover)
      circle.bindTooltip(
        `<div>
          <b>${toTitleCase(item.state ?? '')}, ${toTitleCase(item.country ?? '')}</b><br />
          Impressions: <b>${item.totalImpressions}</b><br />
          Clicks: <b>${item.totalClicks}</b>
        </div>`,
        {
          direction: 'top',
        },
      );
    });

    // Auto-fit map around dots
    const bounds = L.latLngBounds(insights.map(p => [p.latitude, p.longitude] as [number, number]));
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [insights, mapRefs.mapRef.current]);

  const handleRetryMapInitialization = () => {
    setMapKey(k => k + 1);
  };

  const top5States = getTopNStates(insights, toggleButton, 5);
  const totalValue = getTotalValue(top5States, toggleButton);

  return (
    <div className={styles.container}>
      <Typography variant="body-large-semibold" color={carterColors['text-900']}>
        Geo Locations
      </Typography>
      <div className={styles.body_container}>
        <div className={styles.mapSection}>
          <MapContainer
            height="auto"
            mapKey={mapKey}
            mapRefs={mapRefs}
            isMapLoading={isMapLoading}
            error={error}
            onRetryMapInitialization={handleRetryMapInitialization}
          />
        </div>
        {insights && insights.length > 0 ? (
          <div className={styles.stats_wrapper}>
            <ButtonGroup
              buttons={[
                {
                  label: 'Impression',
                },
                {
                  label: 'Clicks',
                },
              ]}
              onClick={(label: string) => {
                setToggleButton(label === 'Impression' ? 'totalImpressions' : 'totalClicks');
              }}
            />
            <div className={styles.states_info}>
              <Typography variant="body-large-semibold" color={carterColors['text-900']}>
                Top 5 States
              </Typography>
              {top5States.map((data, index) => (
                <div className={styles.bar_wrapper} key={index}>
                  <div
                    className={styles.progress_bar}
                    style={{
                      width: getProgressWidth(Number(data[toggleButton]), totalValue),
                    }}
                  ></div>
                  <div className={styles.bar_info}>
                    <Typography variant="body-bold">{toTitleCase(data.state ?? '')}</Typography>
                    <Typography variant="caption-bold">{data[toggleButton]}</Typography>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className={styles.no_data}>
            <Typography>No Data Found</Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default MapViewHelper;
