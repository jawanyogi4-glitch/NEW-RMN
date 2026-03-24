'use client';

import React from 'react';
import { Button } from 'shyftlabs-dsl';
import { MapPin } from 'lucide-react';
import { useGeolocationMapDialog } from './geolocation-map-dialog';
import { LocationData } from './geolocation-targeting-form.component';

interface GeolocationMapButtonProps {
  selectedLocations: LocationData[];
  onLocationSelect?: (location: LocationData) => void;
  onLocationRemove?: (locationId: string) => void;
  onLocationUpdate?: (location: LocationData) => void;
  isReadOnly?: boolean;
  buttonLabel?: string;
  variant?: 'primary' | 'secondary' | 'tertiary';
}

const GeolocationMapButton: React.FC<GeolocationMapButtonProps> = ({
  selectedLocations,
  onLocationSelect,
  onLocationRemove,
  onLocationUpdate,
  isReadOnly = false,
  buttonLabel = 'Select Location',
  variant = 'primary',
}) => {
  const { openDialog } = useGeolocationMapDialog();

  const handleOpenDialog = () => {
    openDialog({
      selectedLocations,
      onLocationSelect,
      onLocationRemove,
      onLocationUpdate,
      isReadOnly,
    });
  };

  return (
    <Button
      variant={variant}
      label={buttonLabel}
      icon={<MapPin size={16} />}
      onClick={handleOpenDialog}
      disabled={isReadOnly}
    />
  );
};

export default GeolocationMapButton;