import { useState, useMemo } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { AdvertisersForDspAccountsQueryVariables } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';

type TListForTabularAutocomplete = {
  id: string;
  name: string;
};

export const useAdvertiserSelectionForOffsite = () => {
  const advertiserService = useMemo(() => new AdvertiserService(), []);

  const [advertiserList, setAdvertiserList] = useState<TListForTabularAutocomplete[]>([]);
  const [loadAdvertisersData, setLoadAdvertisersData] = useState(false);

  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertisersForDspAccountsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const { data: advertiserData, isLoading } = useSWR(
    loadAdvertisersData ? ['advertisers-offsite-selection', advertiserFilters] : null,
    ([, filters]) => advertiserService.getAdvertisersForDspAccounts(filters),
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 60000,
      onSuccess: response => {
        const newAdvertisers: TListForTabularAutocomplete[] =
          response?.data?.advertisersForDspAccounts?.content?.map(advertiser => ({
            name: advertiser?.name ?? '',
            id: advertiser?.id ?? '',
          })) || [];
        setAdvertiserList(prev => unionBy(prev, newAdvertisers, 'id'));
      },
    },
  );

  const hasNextPage = Number(advertiserData?.data?.advertisersForDspAccounts?.totalCount) > advertiserList.length;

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
    isLoading,
    hasNextPage,
    loadAdvertisersData,
    setLoadAdvertisersData,
    handleAdvertiserPagination,
    handleAdvertiserSearch,
  };
};
