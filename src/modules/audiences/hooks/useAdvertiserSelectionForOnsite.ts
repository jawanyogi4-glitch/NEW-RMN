import { useState, useMemo } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { AdvertisersQueryVariables } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';
import { SelectList } from '@/types/common';

export const useAdvertiserSelectionForOnsite = () => {
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [advertiserList, setAdvertiserList] = useState<SelectList[]>([]);
  const [loadAdvertisersData, setLoadAdvertisersData] = useState(false);

  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const { data: advertiserData, isLoading } = useSWR(
    loadAdvertisersData ? ['advertisers-onsite-selection', advertiserFilters] : null,
    async ([, filters]) => advertiserService.getAllAdvertisers(filters),
    {
      onSuccess: response => {
        let newAdvertisers: SelectList[] =
          response.data.advertisers?.content?.map(advertiser => ({
            label: advertiser?.name,
            value: advertiser?.id,
          })) || [];

        setAdvertiserList(prev => unionBy(prev, newAdvertisers, 'value'));
      },
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 60000,
    },
  );

  const hasNextPage = Number(advertiserData?.data.advertisers?.totalCount) > advertiserList.length;

  const handleAdvertiserPagination = () => {
    if (hasNextPage && !isLoading) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const handleAdvertiserSearch = (name?: string) => {
    setAdvertiserList([]);
    setAdvertiserFilters(prev => ({
      ...prev,
      page: 1,
      filters: { ...(prev.filters ?? {}), name },
    }));
  };

  return {
    advertiserList,
    hasNextPage,
    isLoading,
    loadAdvertisersData,
    setLoadAdvertisersData,
    setAdvertiserList,
    handleAdvertiserPagination,
    handleAdvertiserSearch,
  };
};
