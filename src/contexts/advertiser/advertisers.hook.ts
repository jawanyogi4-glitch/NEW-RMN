import { Dispatch, SetStateAction, useMemo, useState } from 'react';
import unionBy from 'lodash/unionBy';
import useSWR from 'swr';
import { AdvertisersQueryVariables } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';

const useAdvertiser = (options: Partial<AdvertisersQueryVariables>) => {
  const { page = 1, pageSize = 100, ...rest } = options;
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const { data } = useSWR({ key: 'advertiserList', ...options }, () =>
    advertiserService.getAllAdvertisers({
      page,
      pageSize,
      ...rest,
    }),
  );
  const advertiserList = useMemo(
    () => data?.data?.advertisers?.content?.map(item => ({ label: item?.name, value: item?.id, item })),
    [data],
  );
  return advertiserList ?? [];
};

export const getAdvertiserList = (
  options?: AdvertisersQueryVariables,
  setAdvertiserFilters?: Dispatch<SetStateAction<AdvertisersQueryVariables>>,
) => {
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [advertiserList, setAdvertiserList] = useState<any[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    {
      key: 'advertiserListDropdown',
      ...options,
      ...options?.filters,
    },
    payload => {
      const { page, pageSize, sort, filters } = payload;
      return advertiserService.getAllAdvertisers(
        {
          page: page,
          pageSize: pageSize,
          filters: {
            ...filters,
          },
          sort: sort || '+name',
        },
        { silent: true },
      );
    },
    {
      onSuccess: response => {
        if (response?.data?.advertisers?.content) {
          const advList =
            response?.data?.advertisers?.content?.map(item => ({ value: item?.id, label: item?.name })) ?? [];
          setAdvertiserList(prev => (options?.page === 1 ? advList : unionBy(prev, advList, 'value')));
        }
      },
    },
  );

  const handleSearch = (text?: string) => {
    if (options?.filters?.name !== text) {
      setAdvertiserList([]);
      setAdvertiserFilters?.({ ...options, filters: { ...options?.filters, name: text } });
    }
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.data?.advertisers?.totalCount);
    const currentRecords = advertiserList?.length;
    if (currentRecords < totalRecords && !isLoading && !isValidating) {
      setAdvertiserFilters?.(prev => ({ ...prev, page: (prev.page ?? 1) + 1 }));
    }
  };

  const handleFormScroll = (scroll: EventTarget & HTMLUListElement) => {
    const { scrollTop, clientHeight, scrollHeight } = scroll;
    const currPosition = Math.floor(scrollHeight - scrollTop);
    if (currPosition - clientHeight <= 1) {
      const totalRecords = Number(data?.data?.advertisers?.totalCount);
      const currentRecords = advertiserList?.length;
      if (currentRecords < totalRecords) {
        setAdvertiserFilters?.(prev => ({ ...prev, page: (prev.page ?? 1) + 1 }));
      }
    }
  };

  return {
    advertiserList,
    isLoading,
    totalCount: Number(data?.data?.advertisers?.totalCount),
    handleSearch,
    handleScroll,
    handleFormScroll,
  };
};

export default useAdvertiser;
