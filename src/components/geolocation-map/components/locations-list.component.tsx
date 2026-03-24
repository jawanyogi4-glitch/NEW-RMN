import React from 'react';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { Edit2, Trash } from 'lucide-react';
import { LocationData } from '../types';
import styles from '../geolocation-map.module.scss';

interface LocationsListProps {
  selectedLocations: LocationData[];
  onLocationRemove?: (locationId: string) => void;
  onLocationFocus?: (locationId: string) => void;
  handleEnableEdit?: (location: any) => void;
  isReadOnly: boolean;
  editLocationData: any;
}

export const LocationsList: React.FC<LocationsListProps> = ({
  selectedLocations,
  onLocationRemove,
  onLocationFocus,
  handleEnableEdit,
  isReadOnly,
  editLocationData,
}) => {
  if (selectedLocations.length === 0) {
    return null;
  }

  return (
    <div className={styles.locationsList}>
      {selectedLocations.map(location => (
        <div key={location.id} className={styles.locationItem}>
          <div
            className={styles.locationInfo}
            onClick={() => onLocationFocus?.(location.id)}
            style={{ cursor: onLocationFocus ? 'pointer' : 'default' }}
          >
            <Typography variant="body-semibold" color={carterColors['text-900']}>
              {[location?.city, location?.state, location?.country].filter(Boolean).join(', ')}
            </Typography>
            <Typography color={carterColors['text-900']}>
              {location.rangeInKms ? `Circle: ${location.rangeInKms}Km` : 'Territory'}
            </Typography>
          </div>
          <div className={styles.locationActions}>
            {editLocationData?.id !== location.id && (
              <Button
                variant="tertiary"
                size="small"
                icon={<Edit2 size={12} />}
                disabled={isReadOnly}
                onClick={() => handleEnableEdit?.(location)}
              />
            )}
            <Button
              variant="tertiary"
              size="small"
              icon={<Trash size={12} color={carterColors['red-700']} />}
              onClick={() => onLocationRemove?.(location.id)}
              disabled={isReadOnly}
            />
          </div>
        </div>
      ))}
    </div>
  );
};
