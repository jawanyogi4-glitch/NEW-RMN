import { useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { Demographic } from 'types';
import DemographicService from '@/services/demographic/demographic.service';

type MasterCityRecordType = {
  [country: string]: {
    [state: string]: Demographic[];
  };
};

export type MasterCitySelectedRecordType<T> = {
  name: string;
  countryCode: string;
  flag: string;
  states: {
    name: string;
    cities: T[];
  }[];
};

export const getCountryFlagFromCode = (code: string) =>
  code.toUpperCase().replace(/./g, char => String.fromCodePoint(127397 + char.charCodeAt(0)));

export const getCountryFullName = (code: string, locale = 'en') => {
  return new Intl.DisplayNames([locale], { type: 'region' }).of(code.toUpperCase());
};

const convertCityListToMasterRecord = (cities: Demographic[]) => {
  const finalRecord = cities.reduce((acc, city) => {
    const { country, state } = city;

    if (!acc[country]) {
      acc[country] = {};
    }

    if (!acc[country][state]) {
      acc[country][state] = [];
    }

    acc[country][state].push(city);

    return acc;
  }, {} as MasterCityRecordType);
  return finalRecord;
};

export const convertCityListToSelectionList = (cities?: Demographic[]): MasterCitySelectedRecordType<string>[] => {
  if (cities?.length) {
    const masterRecord = convertCityListToMasterRecord(cities);
    const finalList = Object.entries(masterRecord).map(([countryCode, stateObj]) => {
      return {
        name: getCountryFullName(countryCode) as string,
        countryCode,
        flag: getCountryFlagFromCode(countryCode),
        states: Object.entries(stateObj).map(([stateName, cityList]) => ({
          name: stateName,
          cities: cityList.map(item => item.city),
        })),
      };
    });
    return finalList;
  }
  return [];
};

const isIncludedIn = (parent: string, child: string) => parent.toLowerCase().includes(child.toLowerCase());

export const useDemographicListHelper = ({ blockAPI }: { blockAPI?: boolean } = { blockAPI: false }) => {
  const demographicService = useMemo(() => new DemographicService(), []);
  const [masterCityRecord, setMasterCityRecord] = useState<MasterCityRecordType>({});
  const [countryList, setCountryList] = useState<string[]>([]);
  const expandedRecordsRef = useRef<MasterCitySelectedRecordType<Demographic>[]>([]);
  const [expandedRecords, setExpandedRecords] = useState<MasterCitySelectedRecordType<Demographic>[]>([]);

  const expandedRecordsCount = expandedRecords.reduce((countryAcc, country) => {
    return (
      countryAcc +
      country.states.reduce((stateAcc, state) => {
        return stateAcc + state.cities.length;
      }, 0)
    );
  }, 0);

  const { data, isLoading, isValidating } = useSWR(
    { key: 'demographics', setMasterCityRecord, setCountryList, blockAPI },
    payload => (!payload.blockAPI ? demographicService.getDemographics({ page: 1, pageSize: 400 }) : undefined),
    {
      onSuccess: response => {
        if (Number(response?.demographics?.totalCount) > 0) {
          const cities = (response?.demographics?.content as Demographic[]) ?? [];
          const finalRecord = convertCityListToMasterRecord(cities);
          setMasterCityRecord(finalRecord);
          setCountryList(Object.keys(finalRecord));
        }
      },
    },
  );

  const handleCountrySearch = (search?: string) => {
    let countries = Object.keys(masterCityRecord);
    if (search) {
      countries = countries.filter(item => isIncludedIn(getCountryFullName(item) as string, search));
    }
    setCountryList(countries);
  };

  const handleStateSearch = (search?: string) => {
    let states = expandedRecordsRef.current;
    if (search) {
      states = states
        .map(country => {
          const isCountryMatch = isIncludedIn(country.name, search);

          const filteredStates = country.states
            .map(state => {
              const isStateMatch = isIncludedIn(state.name, search);

              const matchingCities = state.cities.filter(city => isIncludedIn(city.city, search));

              if (isStateMatch) {
                // State matched: include full state
                return { ...state };
              }

              if (matchingCities.length > 0) {
                // Cities matched: include only matching cities
                return { ...state, cities: matchingCities };
              }

              return null;
            })
            .filter(Boolean);

          if (isCountryMatch) {
            // Country matched: return full country (with all states and cities)
            return { ...country };
          }

          if (filteredStates.length > 0) {
            // State or City matched: return country with filtered states
            return { ...country, states: filteredStates };
          }

          return null;
        })
        .filter(Boolean) as any;
    }
    setExpandedRecords(states);
  };

  const handleCountrySelect = (countryCode: string) => {
    const isAlreadyExpanded = expandedRecords.some(item => item.countryCode === countryCode);
    if (isAlreadyExpanded) {
      const newList = expandedRecords.filter(item => item.countryCode !== countryCode);
      expandedRecordsRef.current = newList;
      setExpandedRecords(newList);
    } else {
      const newRecord: MasterCitySelectedRecordType<Demographic> = {
        name: getCountryFullName(countryCode) as string,
        countryCode,
        flag: getCountryFlagFromCode(countryCode),
        states: [],
      };
      if (masterCityRecord[countryCode]) {
        newRecord.states = Object.entries(masterCityRecord[countryCode]).map(([state, cities]) => ({
          name: state,
          cities,
        }));
      }
      expandedRecordsRef.current = expandedRecords.concat(newRecord);
      setExpandedRecords(prev => prev.concat(newRecord));
    }
  };

  return {
    isLoading: isLoading || isValidating,
    masterCityRecord,
    rawData: data?.demographics,
    countries: countryList,
    handleCountrySearch,
    handleStateSearch,
    handleCountrySelect,
    expandedRecords,
    expandedRecordsCount,
  };
};
