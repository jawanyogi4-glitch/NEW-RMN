import { Demographic } from 'types';
import { carterColors, Typography } from 'shyftlabs-dsl';
import { Trash2Icon } from 'lucide-react';
import { convertCityListToSelectionList } from '@/modules/campaign-forms/ad-item/helper/demographics-list.helper';
import EmptyDemographics from '../empty-demographics/empty-demographics.component';
import styles from './selected-countries.module.scss';

interface ISelectedCounties {
  list?: Demographic[];
  onCityRemove?: (city: string) => void;
}

const SelectedCountries: React.FC<ISelectedCounties> = props => {
  const { list, onCityRemove } = props;
  const selectedList = convertCityListToSelectionList(list);
  if (!list?.length) {
    return (
      <EmptyDemographics
        title="Select Locations"
        extraSpace
        description="Selected Location will be visible, that will be used to target the Audience"
      />
    );
  }

  return (
    <div className={styles.container}>
      {selectedList.map(country => (
        <div className={styles.country} key={country.countryCode}>
          <div className={styles.country_name_wrapper}>
            <span>{country.flag}</span>
            <Typography variant="body-large-medium" color={carterColors['text-900']}>
              {country.name}
            </Typography>
          </div>

          {country.states.map(state => (
            <div key={state.name} className={styles.state}>
              <Typography variant="body-regular">{state.name}</Typography>
              {state.cities.map(city => (
                <div key={city} className={styles.city}>
                  <Typography variant="body-medium" color={carterColors['text-900']}>
                    {city}
                  </Typography>
                  <Trash2Icon color={carterColors['red-500']} size={20} onClick={() => onCityRemove?.(city)} />
                </div>
              ))}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default SelectedCountries;
