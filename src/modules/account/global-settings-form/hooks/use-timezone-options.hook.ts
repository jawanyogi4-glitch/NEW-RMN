import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { TimezonesQueryVariables } from 'types';
import TimezoneService from '@/services/timezone/timezone.service';

type TimezoneOption = { label: string; value: string };

type UseTimezoneOptionsParams = {
  initialTimezone?: string | null;
};

const formatTimezoneLabel = (timezone?: string | null) => timezone?.replaceAll('_', ' ') ?? '';

export const useTimezoneOptions = ({ initialTimezone }: UseTimezoneOptionsParams = {}) => {
  const timezoneService = useMemo(() => new TimezoneService(), []);
  const [timezoneList, setTimezoneList] = useState<TimezoneOption[]>(
    initialTimezone ? [{ label: formatTimezoneLabel(initialTimezone), value: initialTimezone }] : [],
  );
  const [loadTimezoneData, setLoadTimezoneData] = useState(false);
  const [timezoneFilters, setTimezoneFilters] = useState<TimezonesQueryVariables>({
    page: 1,
    pageSize: 20,
  });

  const {
    data: timezoneFromQuery,
    isLoading: isLoadingTimezone,
    isValidating: isValidatingTimezone,
  } = useSWR(
    loadTimezoneData
      ? {
          key: 'timezones',
          timezoneFilters,
        }
      : null,
    payload => timezoneService.getTimezones(payload.timezoneFilters, { silent: true }),
    {
      onSuccess: response => {
        const localList =
          response?.timezones?.content?.map(item => ({
            label: formatTimezoneLabel(item?.timeZoneName),
            value: item?.timeZoneName ?? '',
          })) ?? [];
        setTimezoneList(prev => unionBy(prev, localList, 'value'));
      },
    },
  );

  const timezoneOptions = useMemo(
    () => timezoneList.map(item => ({ label: item.label, value: item.value })),
    [timezoneList],
  );

  const totalCount = Number(timezoneFromQuery?.timezones?.totalCount) || timezoneOptions.length;

  const handleTimezoneScroll = () => {
    if (totalCount > timezoneList.length) {
      setTimezoneFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const loadTimezoneDetails = () => {
    if (!loadTimezoneData) {
      setLoadTimezoneData(true);
    }
  };

  const knownOptions = useMemo(
    () => (initialTimezone ? [{ label: formatTimezoneLabel(initialTimezone), value: initialTimezone }] : undefined),
    [initialTimezone],
  );

  return {
    timezoneOptions,
    knownOptions,
    totalCount,
    isLoading: isLoadingTimezone || isValidatingTimezone,
    loadTimezoneDetails,
    handleTimezoneScroll,
  };
};
