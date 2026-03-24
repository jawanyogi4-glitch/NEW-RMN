import unionBy from 'lodash/unionBy';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { CreativeFilters, CreativesQueryVariables } from 'types';
import CreativeService from '@/services/creative/creative.service';

export const useCreativesListForAdItemTargetingPerformance = (additionalFilters: CreativeFilters = {}) => {
  const creativeService = useMemo(() => new CreativeService(), []);
  const [filters, setFilters] = useState<CreativesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const [list, setList] = useState<Array<Record<'label' | 'value', string>>>([]);

  const { data, isLoading, isValidating } = useSWR(
    additionalFilters.adItemIds?.length
      ? { key: 'creatives-for-ad-item-targeting-performance', filters, additionalFilters, setList }
      : null,
    payload =>
      creativeService.getCreatives(
        {
          ...payload.filters,
          filters: {
            ...payload.filters.filters,
            ...payload.additionalFilters,
          },
        },
        { silent: true },
      ),
    {
      onSuccess: response => {
        const newList =
          response.content.map(item => ({ label: `${item?.id} - ${item?.name}`, value: item?.id ?? '' })) ?? [];
        setList(prev => (filters.page === 1 ? newList : unionBy(prev, newList, 'value')));
      },
    },
  );

  const handleSearch = (search?: string) => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (Number(data?.totalCount) > list.length) {
      setFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list,
    totalCount: Number(data?.totalCount),
    loading: isLoading || isValidating,
    handleSearch,
    handleScroll,
  };
};
