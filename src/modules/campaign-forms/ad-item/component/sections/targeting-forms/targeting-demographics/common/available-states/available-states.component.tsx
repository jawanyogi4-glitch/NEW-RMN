import { Demographic } from 'types';
import {  CarterAccordion, carterColors, Typography } from 'shyftlabs-dsl';
import { Checkbox } from '@/lib/material-ui';
import { MasterCitySelectedRecordType } from '@/modules/campaign-forms/ad-item/helper/demographics-list.helper';
import EmptyDemographics from '../empty-demographics/empty-demographics.component';
import styles from './available-states.module.scss';

interface IAvailableCountries {
  records?: MasterCitySelectedRecordType<Demographic>[];
  selected?: Demographic[];
  handleChange: (updatedDemographic: Demographic[]) => void;
}

const AvailableStates: React.FC<IAvailableCountries> = props => {
  const { records, selected, handleChange } = props;

  if (!records?.length) {
    return (
      <EmptyDemographics
        title="Click on Country"
        description="Based on Selected country sub-location will be visible"
      />
    );
  }

  const isCityChecked = (city: Demographic) =>
    selected?.some(s => s.city === city.city && s.state === city.state && s.country === city.country);

  const isStateChecked = (state: MasterCitySelectedRecordType<Demographic>['states'][number]) => {
    const allCities = state.cities;
    const checked = allCities.every(city => isCityChecked(city));
    const indeterminate = allCities.some(city => isCityChecked(city)) && !checked;
    return { checked, indeterminate };
  };

  const isCountryChecked = (country: MasterCitySelectedRecordType<Demographic>) => {
    const allCities = country.states.flatMap(state => state.cities);
    const checked = allCities.every(city => isCityChecked(city));
    const indeterminate = allCities.some(city => isCityChecked(city)) && !checked;
    return { checked, indeterminate };
  };

  const handleCountryClick = (country: MasterCitySelectedRecordType<Demographic>, checked?: boolean) => {
    let citiesToUpdate = selected ?? [];
    const allCities = country.states.flatMap(state => state.cities);
    if (checked) {
      const newCities = allCities.filter(city => !isCityChecked(city));
      citiesToUpdate = citiesToUpdate.concat(newCities);
    } else {
      citiesToUpdate = citiesToUpdate.filter(s => s.country !== country.countryCode);
    }
    handleChange(citiesToUpdate);
  };

  const handleStateCheck = (state: MasterCitySelectedRecordType<Demographic>['states'][number], checked?: boolean) => {
    let citiesToUpdate = selected ?? [];
    if (checked) {
      const newCities = state.cities.filter(city => !isCityChecked(city));
      citiesToUpdate = citiesToUpdate.concat(newCities);
    } else {
      citiesToUpdate = citiesToUpdate.filter(s => s.state !== state.name);
    }
    handleChange(citiesToUpdate);
  };

  const handleCityCheck = (city: Demographic, checked?: boolean) => {
    let citiesToUpdate = selected ?? [];
    if (checked) {
      citiesToUpdate = citiesToUpdate.concat(city);
    } else {
      citiesToUpdate = citiesToUpdate.filter(
        s => !(s.city === city.city && s.state === city.state && s.country === city.country),
      );
    }
    handleChange(citiesToUpdate);
  };

  return (
    <div className={styles.container}>
      {records.map(country => (
        <CarterAccordion
          key={country.countryCode}
          contentPadding={0}
          headerHeight={40}
          title={
            <div className={styles.row_wrapper}>
              <Checkbox
                {...isCountryChecked(country)}
                style={{
                  color: carterColors['brand-600'],
                  padding: 0,
                }}
                onClick={e => e.stopPropagation()}
                onChange={e => {
                  handleCountryClick(country, e.target.checked);
                }}
              />
              <span>{country.flag}</span>
              <Typography>{country.name}</Typography>
            </div>
          }
        >
          {country.states.map(state => (
            <CarterAccordion
              key={state.name}
              contentPadding={0}
              headerHeight={40}
              title={
                <div className={styles.row_wrapper}>
                  <Checkbox
                    {...isStateChecked(state)}
                    style={{
                      color: carterColors['brand-600'],
                      padding: 0,
                    }}
                    onClick={e => e.stopPropagation()}
                    onChange={e => {
                      handleStateCheck(state, e.target.checked);
                    }}
                  />
                  <Typography>{state.name}</Typography>
                </div>
              }
            >
              <div className={styles.city_wrapper}>
                {state.cities.map(city => (
                  <div key={city.id} className={styles.city_name}>
                    <Checkbox
                      checked={isCityChecked(city)}
                      style={{
                        color: carterColors['brand-600'],
                        padding: 0,
                      }}
                      onChange={({ target }) => handleCityCheck(city, target.checked)}
                    />
                    <Typography>{city.city}</Typography>
                  </div>
                ))}
              </div>
            </CarterAccordion>
          ))}
        </CarterAccordion>
      ))}
    </div>
  );
};

export default AvailableStates;
