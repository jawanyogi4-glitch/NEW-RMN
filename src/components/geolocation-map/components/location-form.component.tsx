import React from 'react';
import { Button, Typography, carterColors } from 'shyftlabs-dsl';
import { Trash } from 'lucide-react';
import type { Polygon, MultiPolygon } from 'geojson';
import { PlaceFeature, AreaType } from '../types';
import styles from '../geolocation-map.module.scss';
import { SearchBox } from './area-search-box.component';
import { AreaControls } from './area-controls.component';

interface LocationFormProps {
  currentPlace: PlaceFeature | null;
  selectedLocationText: string;
  areaType: AreaType;
  selectedRadius: string;
  currentGeometry: Polygon | MultiPolygon | null;
  isLoadingTerritory: boolean;
  territoryError: string | null;
  searchQuery: string;
  showResults: boolean;
  isSearching: boolean;
  searchResults: PlaceFeature[];
  isReadOnly: boolean;
  isEditing?: boolean;
  onSearchInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSelectPlace: (feature: PlaceFeature) => void;
  onAreaTypeChange: (value: string) => void;
  onRadiusChange: (newRadius: string) => void;
  onSaveLocation: () => void;
  onClearLocation: () => void;
  onClearSearch: () => void;
}

export const LocationForm: React.FC<LocationFormProps> = ({
  currentPlace,
  selectedLocationText,
  areaType,
  selectedRadius,
  currentGeometry,
  isLoadingTerritory,
  territoryError,
  searchQuery,
  showResults,
  isSearching,
  searchResults,
  isReadOnly,
  isEditing = false,
  onSearchInput,
  onSelectPlace,
  onAreaTypeChange,
  onRadiusChange,
  onSaveLocation,
  onClearLocation,
  onClearSearch,
}) => {
  return (
    <div className={styles.newLocationSection}>
      <div className={styles.locationItem}>
        <div className={styles.locationInfo}>
          <Typography variant="body-semibold" color={carterColors['text-900']}>
            {isEditing ? 'Edit Selected Location' : 'New Target Location'}
          </Typography>
          <Typography color={carterColors['text-900']}>{selectedLocationText || 'Select a Location'}</Typography>
        </div>
        <div className={styles.locationActions}>
          <Button
            variant="tertiary"
            icon={<Trash size={12} />}
            size="small"
            disabled={isReadOnly || !currentPlace}
            onClick={onClearLocation}
          />
        </div>
      </div>

      <div className={styles.locationForm}>
        <SearchBox
          searchQuery={searchQuery}
          showResults={showResults}
          isSearching={isSearching}
          searchResults={searchResults}
          onSearchInput={onSearchInput}
          onSelectPlace={onSelectPlace}
          isReadOnly={isReadOnly}
          onClearSearch={onClearSearch}
        />

        <AreaControls
          areaType={areaType}
          selectedRadius={selectedRadius}
          isLoadingTerritory={isLoadingTerritory}
          territoryError={territoryError}
          currentGeometry={currentGeometry}
          isReadOnly={isReadOnly}
          onAreaTypeChange={onAreaTypeChange}
          onRadiusChange={onRadiusChange}
        />

        <Button
          variant="primary"
          label="Save Location"
          onClick={onSaveLocation}
          style={{
            alignSelf: 'flex-end',
          }}
          disabled={isReadOnly || !currentPlace || (areaType === 'territory' && !currentGeometry)}
        />
      </div>
    </div>
  );
};
