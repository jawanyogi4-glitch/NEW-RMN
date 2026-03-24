'use client';
import React, { useState } from 'react';
import { Edit2, Trash2, MapPin } from 'lucide-react';
import { Button, Typography } from 'shyftlabs-dsl';
import { LocationData } from './geolocation-targeting-form.component';
import styles from './location-management-panel.module.scss';

interface LocationManagementPanelProps {
  selectedLocations: LocationData[];
  onLocationEdit?: (location: LocationData) => void;
  onLocationRemove?: (locationId: string) => void;
  onLocationUpdate?: (location: LocationData) => void;
  isReadOnly?: boolean;
}

const LocationManagementPanel: React.FC<LocationManagementPanelProps> = ({
  selectedLocations = [],
  // onLocationEdit,
  onLocationRemove,
  onLocationUpdate,
  isReadOnly = false,
}) => {
  const [editingLocationId, setEditingLocationId] = useState<string | null>(null);
  const [editRadius, setEditRadius] = useState<string>('');

  const handleEditStart = (location: LocationData) => {
    setEditingLocationId(location.id);
    setEditRadius(location.rangeInKms?.toString() || '1');
  };

  const handleEditSave = (location: LocationData) => {
    if (onLocationUpdate) {
      const updatedLocation: LocationData = {
        ...location,
        rangeInKms: parseInt(editRadius),
      };
      onLocationUpdate(updatedLocation);
    }
    setEditingLocationId(null);
  };

  const handleEditCancel = () => {
    setEditingLocationId(null);
    setEditRadius('');
  };

  const formatLocationDisplay = (location: LocationData) => {
    const parts = [];
    if (location.city) parts.push(location.city);
    if (location.state) parts.push(location.state);
    if (location.country) parts.push(location.country);
    return parts.join(', ') || 'Unknown Location';
  };

  const getAreaTypeDisplay = (location: LocationData) => {
    return location.rangeInKms ? 'Circle' : 'Territory';
  };

  const getRadiusDisplay = (location: LocationData) => {
    return location.rangeInKms ? `${location.rangeInKms}km` : 'Not Defined';
  };

  const radiusOptions = [
    { label: '1 KM', value: '1' },
    { label: '5 KM', value: '5' },
    { label: '10 KM', value: '10' },
    { label: '12 KM', value: '12' },
    { label: '25 KM', value: '25' },
    { label: '50 KM', value: '50' },
  ];

  return (
    <div className={styles.panelContainer}>
      <div className={styles.panelHeader}>
        <Typography variant="body-large-semibold">Add Target Location</Typography>
        <Button
          variant="primary"
          label="Add New Location"
          onClick={() => {
            /* This will be handled by parent component */
          }}
        />
      </div>

      <div className={styles.locationsList}>
        {selectedLocations.map(location => (
          <div key={location.id} className={styles.locationCard}>
            <div className={styles.locationInfo}>
              <div className={styles.locationHeader}>
                <div className={styles.locationTitle}>
                  <MapPin size={16} className={styles.locationIcon} />
                  <Typography variant="body-medium">{formatLocationDisplay(location)}</Typography>
                </div>

                {!isReadOnly && (
                  <div className={styles.locationActions}>
                    <Button
                      variant="tertiary"
                      icon={<Edit2 size={14} />}
                      onClick={() => handleEditStart(location)}
                      className={styles.actionButton}
                    />
                    <Button
                      variant="tertiary"
                      icon={<Trash2 size={14} />}
                      onClick={() => onLocationRemove?.(location.id)}
                      className={styles.deleteButton}
                    />
                  </div>
                )}
              </div>

              <div className={styles.locationDetails}>
                <div className={styles.areaType}>
                  <Typography variant="caption-regular" color="muted">
                    {getAreaTypeDisplay(location)}
                  </Typography>
                </div>

                {editingLocationId === location.id ? (
                  <div className={styles.editMode}>
                    <div className={styles.radiusEdit}>
                      <Typography variant="caption-regular">Select Radius</Typography>
                      <select
                        value={editRadius}
                        onChange={e => setEditRadius(e.target.value)}
                        className={styles.radiusSelect}
                      >
                        {radiusOptions.map(option => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className={styles.editActions}>
                      <Button variant="tertiary" label="Cancel" onClick={handleEditCancel} size="small" />
                      <Button variant="primary" label="Save" onClick={() => handleEditSave(location)} size="small" />
                    </div>
                  </div>
                ) : (
                  <Typography variant="caption-regular" color="muted">
                    {getRadiusDisplay(location)}
                  </Typography>
                )}
              </div>
            </div>
          </div>
        ))}

        {selectedLocations.length === 0 && (
          <div className={styles.emptyState}>
            <Typography variant="body-regular" color="muted">
              No locations selected
            </Typography>
            <Typography variant="caption-regular" color="muted">
              Click on the map or search to add locations
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};

export default LocationManagementPanel;
