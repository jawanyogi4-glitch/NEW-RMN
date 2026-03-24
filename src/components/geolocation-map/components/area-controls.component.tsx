import React from 'react';
import { Typography, CarterRadioGroup, CarterSelect, carterColors } from 'shyftlabs-dsl';
import type { Polygon, MultiPolygon } from 'geojson';
import { AreaType } from '../types';
import { RADIUS_OPTIONS } from '../constants';
import styles from '../geolocation-map.module.scss';

interface AreaControlsProps {
  areaType: AreaType;
  selectedRadius: string;
  isLoadingTerritory: boolean;
  territoryError: string | null;
  currentGeometry: Polygon | MultiPolygon | null;
  isReadOnly: boolean;
  onAreaTypeChange: (value: string) => void;
  onRadiusChange: (newRadius: string) => void;
}

export const AreaControls: React.FC<AreaControlsProps> = ({
  areaType,
  selectedRadius,
  isLoadingTerritory,
  territoryError,
  currentGeometry,
  isReadOnly,
  onAreaTypeChange,
  onRadiusChange,
}) => {
  return (
    <div className={styles.areaSection}>
      <div className={styles.areaControls}>
        <div className={styles.radio_box}>
          <Typography variant="body-medium">Area</Typography>
          <CarterRadioGroup
            value={areaType}
            onValueChange={onAreaTypeChange}
            options={[
              { label: 'Circle', value: 'circle' },
              { label: 'Territory', value: 'territory' },
            ]}
            radioFirst={true}
            disabled={isReadOnly}
          />
        </div>

        {areaType === 'circle' && (
          <div className={styles.radiusSection}>
            <CarterSelect
              options={RADIUS_OPTIONS}
              value={selectedRadius}
              onChange={({ target }) => onRadiusChange(target.value)}
              label="Select Radius"
              placeholder="Choose radius"
              disabled={isReadOnly}
            />
          </div>
        )}

        {areaType === 'territory' && isLoadingTerritory && (
          <div style={{ marginTop: '0.5rem' }}>
            <Typography variant="caption-regular" color="muted">
              Loading territory boundaries...
            </Typography>
          </div>
        )}

        {areaType === 'territory' && territoryError && (
          <div style={{ marginTop: '0.5rem' }}>
            <Typography variant="caption-regular" color={carterColors['red-700']}>
              {territoryError}
            </Typography>
          </div>
        )}

        {areaType === 'territory' && currentGeometry && !isLoadingTerritory && !territoryError && (
          <div style={{ marginTop: '0.5rem' }}>
            <Typography variant="caption-regular" color={carterColors['green-500']}>
              ✓ Territory boundaries loaded
            </Typography>
          </div>
        )}
      </div>
    </div>
  );
};