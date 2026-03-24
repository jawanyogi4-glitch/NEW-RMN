import { carterColors, SearchInput, Typography } from 'shyftlabs-dsl';
import { Demographic } from 'types';
import { useEffect } from 'react';
import { useDemographicListHelper } from '../../../../helper/demographics-list.helper';
import styles from '../../../../styles/sections/targeting-forms/targeting-demographics.module.scss';
import SelectedCountries from './common/selected-countries/selected-countries.component';
import AvailableCountries from './common/available-countries/available-countries.component';
import AvailableStates from './common/available-states/available-states.component';

interface ITargetingDemographicsForm {
  enableFetch?: boolean;
  isEditMode?: boolean;
  defaultSelected?: boolean;
  isEditable?: boolean;
  selectedList?: Demographic[];
  handleChange: (updatedDemographic: Demographic[]) => void;
}

const TargetingDemographicsForm: React.FC<ITargetingDemographicsForm> = props => {
  const { enableFetch = true, isEditMode, isEditable, selectedList, defaultSelected, handleChange } = props;
  const {
    masterCityRecord,
    countries,
    expandedRecords,
    expandedRecordsCount,
    handleCountrySearch,
    handleStateSearch,
    handleCountrySelect,
  } = useDemographicListHelper({ blockAPI: !isEditable || !enableFetch });

  const handleCityRemove = (cityId: string) => {
    const updatedDemographic = selectedList?.filter(item => item.city !== cityId);
    handleChange(updatedDemographic || []);
  };
  useEffect(() => {
    if (!isEditMode && defaultSelected && countries && countries.length > 0) {
      const combinedArray = Object.values(masterCityRecord).flatMap(country => Object.values(country).flat());
      handleChange(combinedArray);
    }
  }, [defaultSelected, countries]);
  return (
    <div className={styles.container}>
      {isEditable && (
        <div className={styles.country_section}>
          <div className={styles.header_wrapper}>
            <Typography variant="body-medium" color={carterColors['text-600']}>
              Country Found: {countries.length ?? 0}
            </Typography>
          </div>
          <SearchInput onSearch={handleCountrySearch} placeholder="Search Country" />
          <AvailableCountries
            countries={countries}
            expandedCountries={expandedRecords.map(item => item.countryCode)}
            onCountryClick={handleCountrySelect}
          />
        </div>
      )}

      {isEditable && (
        <div className={styles.state_selection}>
          <div className={styles.header_wrapper}>
            <Typography variant="body-medium" color={carterColors['text-600']}>
              Locations Found: {expandedRecordsCount}
            </Typography>
          </div>
          <SearchInput onSearch={handleStateSearch} placeholder="Search Location" />
          <AvailableStates records={expandedRecords} selected={selectedList} handleChange={handleChange} />
        </div>
      )}

      <div className={styles.selected}>
        <div className={styles.header_wrapper}>
          <Typography variant="body-medium" color={carterColors['text-600']}>
            Selected Location: {selectedList?.length}
          </Typography>
        </div>
        <div className={styles.inner_container}>
          <SelectedCountries list={selectedList} onCityRemove={handleCityRemove} />
        </div>
      </div>
    </div>
  );
};

export default TargetingDemographicsForm;
