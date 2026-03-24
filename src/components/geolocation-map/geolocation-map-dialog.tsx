'use client';

import React from 'react';
import { MapPin } from 'lucide-react';
import { showPopup, closePopup } from '@/redux/actions';
import { LocationData } from './geolocation-targeting-form.component';
import EnhancedGeolocationMap from './enhanced-geolocation-map';
import styles from './geolocation-map-dialog.module.scss';

interface GeolocationMapDialogProps {
  selectedLocations: LocationData[];
  onLocationSelect?: (location: LocationData) => void;
  onLocationRemove?: (locationId: string) => void;
  onLocationUpdate?: (location: LocationData) => void;
  isReadOnly?: boolean;
}

export const openGeolocationMapDialog = (props: GeolocationMapDialogProps) => {
  const {
    selectedLocations,
    onLocationSelect,
    onLocationRemove,
    onLocationUpdate,
    isReadOnly = false,
  } = props;

  const handleLocationSelect = (location: LocationData) => {
    onLocationSelect?.(location);
    closePopup();
  };

  const mapComponent = (
    <div className={styles.dialogMapContainer}>
      <EnhancedGeolocationMap
        selectedLocations={selectedLocations}
        onLocationSelect={handleLocationSelect}
        onLocationRemove={onLocationRemove}
        onLocationUpdate={onLocationUpdate}
        height="600px"
        isReadOnly={isReadOnly}
      />
    </div>
  );

  showPopup({
    title: 'Select Target Location',
    icon: MapPin,
    body: mapComponent,
    confirmButtonProps: {
      label: 'Done',
      onClick: () => closePopup(),
    },
  });
};

// Hook version for easier usage
export const useGeolocationMapDialog = () => {
  const openDialog = (props: GeolocationMapDialogProps) => {
    openGeolocationMapDialog(props);
  };

  return { openDialog };
};

export default openGeolocationMapDialog;