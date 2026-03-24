import React from 'react';
import { CarterInput } from 'shyftlabs-dsl';
import { MapPin } from 'lucide-react';
import { CloseIcon } from '@/lib/icons';
import { PlaceFeature } from '../types';
import { formatAddress, getPlaceIcon } from '../utils';
import styles from '../geolocation-map.module.scss';

interface SearchBoxProps {
  searchQuery: string;
  showResults: boolean;
  isSearching: boolean;
  searchResults: PlaceFeature[];
  onSearchInput: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onSelectPlace: (feature: PlaceFeature) => void;
  isReadOnly: boolean;
  onClearSearch: () => void;
}

export const SearchBox: React.FC<SearchBoxProps> = ({
  searchQuery,
  showResults,
  isSearching,
  searchResults,
  onSearchInput,
  onSelectPlace,
  isReadOnly,
  onClearSearch,
}) => {
  if (isReadOnly) return null;

  return (
    <div className={styles.mapSearchContainer}>
      <div className={styles.mapSearchBox}>
        <MapPin size={20} className={styles.searchIcon} />
        <CarterInput
          placeholder="Search Location"
          value={searchQuery}
          onChange={onSearchInput}
          style={{ border: 'none', outline: 'none', backgroundColor: 'transparent' }}
        />
        <CloseIcon className={styles.searchIcon} onClick={onClearSearch} />
        {isSearching && <div className={styles.spinner} />}
      </div>

      {showResults && searchResults.length > 0 && (
        <ul className={styles.searchResults} role="listbox">
          {searchResults.map((feature, index) => (
            <li
              key={index}
              className={styles.searchResultItem}
              onClick={() => onSelectPlace(feature)}
              role="option"
              tabIndex={0}
              onKeyDown={e => e.key === 'Enter' && onSelectPlace(feature)}
            >
              <span className={styles.resultIcon}>{getPlaceIcon(feature.properties.osm_value || '')}</span>
              <div className={styles.resultContent}>
                <div className={styles.resultName}>{feature.properties.name || 'Unnamed'}</div>
                <div className={styles.resultAddress}>{formatAddress(feature.properties)}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
