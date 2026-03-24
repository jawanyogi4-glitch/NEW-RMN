import { carterColors, Typography } from 'shyftlabs-dsl';
import { MinusIcon, PlusIcon } from '@/lib/icons';
import {
  getCountryFlagFromCode,
  getCountryFullName,
} from '@/modules/campaign-forms/ad-item/helper/demographics-list.helper';
import EmptyDemographics from '../empty-demographics/empty-demographics.component';
import styles from './available-countries.module.scss';

interface IAvailableCountries {
  countries: string[];
  expandedCountries?: string[];
  onCountryClick: (country: string) => void;
}

const AvailableCountries: React.FC<IAvailableCountries> = props => {
  const { countries, expandedCountries, onCountryClick } = props;

  if (!countries.length) {
    return <EmptyDemographics title="No Countries Found" description="Please refine your search term" />;
  }

  return (
    <div className={styles.container}>
      {countries.map(country => (
        <button type="button" key={country} className={styles.country} onClick={() => onCountryClick(country)}>
          <div className={styles.info_container}>
            <span className={styles.flag_wrapper}>{getCountryFlagFromCode(country)}</span>
            <Typography variant="body-regular" color={carterColors['text-800']}>
              {getCountryFullName(country)}
            </Typography>
          </div>
          <div className={styles.icon_container}>
            {expandedCountries?.includes(country) ? <MinusIcon /> : <PlusIcon />}
          </div>
        </button>
      ))}
    </div>
  );
};

export default AvailableCountries;
