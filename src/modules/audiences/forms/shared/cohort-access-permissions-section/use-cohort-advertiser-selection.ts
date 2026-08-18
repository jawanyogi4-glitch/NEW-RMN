import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { AdvertisersForDspAccountsQueryVariables, AdvertisersQueryVariables } from 'types';
import AdvertiserService from '@/services/advertisers/advertisers.service';

export type CohortAdvertiser = {
  id: string;
  name: string;
};

export type CohortAccessVariant = 'onsite' | 'unified';

type AdvertiserFilters = AdvertisersQueryVariables | AdvertisersForDspAccountsQueryVariables;

type AdvertiserPage = {
  content: CohortAdvertiser[];
  totalCount: number;
};

export const useCohortAdvertiserSelection = (variant: CohortAccessVariant) => {
  const advertiserService = useMemo(() => new AdvertiserService(), []);
  const [advertiserList, setAdvertiserList] = useState<CohortAdvertiser[]>([]);
  const [loadAdvertisersData, setLoadAdvertisersData] = useState(false);
  const [advertiserFilters, setAdvertiserFilters] = useState<AdvertiserFilters>({
    page: 1,
    pageSize: 10,
    filters: {},
    sort: '+name',
  });

  const { data, isLoading } = useSWR(
    loadAdvertisersData ? [`advertisers-${variant}-selection`, advertiserFilters] : null,
    async ([, filters]): Promise<AdvertiserPage> => {
      if (variant === 'onsite') {
        const response = await advertiserService.getAllAdvertisers(filters as AdvertisersQueryVariables, {
          silent: true,
        });
        return {
          content:
            response?.data?.advertisers?.content?.map(advertiser => ({
              id: advertiser?.id ?? '',
              name: advertiser?.name ?? '',
            })) || [],
          totalCount: Number(response?.data?.advertisers?.totalCount ?? 0),
        };
      }

      const response = await advertiserService.getAdvertisersForDspAccounts(
        filters as AdvertisersForDspAccountsQueryVariables,
        { silent: true },
      );
      return {
        content:
          response?.data?.advertisersForDspAccounts?.content?.map(advertiser => ({
            id: advertiser?.id ?? '',
            name: advertiser?.name ?? '',
          })) || [],
        totalCount: Number(response?.data?.advertisersForDspAccounts?.totalCount ?? 0),
      };
    },
    {
      revalidateOnFocus: false,
      revalidateOnReconnect: false,
      dedupingInterval: 0,
      onSuccess: page => {
        setAdvertiserList(prev =>
          Number(advertiserFilters.page) === 1 ? page.content : unionBy(prev, page.content, 'id'),
        );
      },
    },
  );

  const hasNextPage = Number(data?.totalCount ?? 0) > advertiserList.length;

  const handleAdvertiserPagination = () => {
    if (hasNextPage && !isLoading) {
      setAdvertiserFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  const handleAdvertiserSearch = (name?: string) => {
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
    setLoadAdvertisersData,
    handleAdvertiserPagination,
    handleAdvertiserSearch,
  };
};
