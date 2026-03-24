'use client';

import React from 'react';
import styles from './geolocation-map.module.scss';
import { EnhancedGeolocationMap } from './index';

export interface LocationData {
  id: string;
  lat: number;
  lng: number;
  country: string;
  state?: string;
  city?: string;
  rangeInKms?: number | null;
  address?: string;
  geometryData?: any; // GeoJSON geometry for territory targeting
}

interface GeolocationTargetingFormProps {
  selectedLocations: LocationData[];
  onLocationSelect?: (location: LocationData) => void;
  onLocationRemove?: (locationId: string) => void;
  onLocationUpdate?: (location: LocationData) => void;
  title?: string;
  subtitle?: string;
  height?: string;
  isReadOnly?: boolean;
}

const GeolocationTargetingForm: React.FC<GeolocationTargetingFormProps> = ({
  selectedLocations = [],
  onLocationSelect,
  onLocationRemove,
  onLocationUpdate,
  height = '500px',
  isReadOnly = false,
}) => {
  return (
    <div className={styles.targetingForm}>
      <EnhancedGeolocationMap
        selectedLocations={selectedLocations}
        onLocationSelect={onLocationSelect}
        onLocationRemove={onLocationRemove}
        onLocationUpdate={onLocationUpdate}
        height={height}
        isReadOnly={isReadOnly}
      />
    </div>
  );
};

export default GeolocationTargetingForm;
