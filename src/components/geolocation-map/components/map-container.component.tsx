import React from 'react';
import { Typography } from 'shyftlabs-dsl';
import styles from '../geolocation-map.module.scss';
import { MapRefs } from '../types';

interface MapContainerProps {
  height: string;
  mapKey: number;
  mapRefs: MapRefs;
  isMapLoading: boolean;
  error: string | null;
  onRetryMapInitialization: () => void;
}

export const MapContainer: React.FC<MapContainerProps> = ({
  height,
  mapKey,
  mapRefs,
  isMapLoading,
  error,
  onRetryMapInitialization,
}) => {
  return (
    <>
      {error && (
        <div style={{ padding: '1rem', background: '#fee', color: '#c00', marginBottom: '1rem' }}>
          <Typography variant="body-medium">{error}</Typography>
          <button onClick={onRetryMapInitialization} style={{ marginTop: '0.5rem' }}>
            Retry Map Initialization
          </button>
        </div>
      )}

      <div className={styles.mapSection}>
        <div key={mapKey} ref={mapRefs.mapContainerRef} style={{ height, width: '100%' }} />
        {isMapLoading && (
          <div className={styles.mapLoading}>
            <Typography variant="body-medium">Loading map...</Typography>
          </div>
        )}
      </div>
    </>
  );
};