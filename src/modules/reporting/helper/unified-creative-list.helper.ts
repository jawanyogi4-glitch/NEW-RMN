import unionBy from 'lodash/unionBy';
import isEqual from 'lodash/isEqual';
import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { SearchUnifiedCreativesQueryVariables, UnifiedCreativeFilters, UnifiedCreativeProjection } from 'types';
import UnifiedCreativeService from '@/services/unified-creatives/unified-creatives.service';

type TUnifiedCreativeList = {
  filters?: UnifiedCreativeFilters;
  invokeAPI?: boolean;
};

const useUnifiedCreativeListForReport = (options: TUnifiedCreativeList = {}) => {
  const { filters = {}, invokeAPI } = options;
  const prevFiltersRef = useRef(filters);

  const creativeService = useMemo(() => new UnifiedCreativeService(), []);
  const [creativeList, setCreativeList] = useState<UnifiedCreativeProjection[]>([]);

  const [campaignFilters, setCampaignFilters] = useState<SearchUnifiedCreativesQueryVariables>({
    page: 1,
    pageSize: 10,
    filters,
  });

  useEffect(() => {
    if (!isEqual(prevFiltersRef.current, filters)) {
      prevFiltersRef.current = filters;

      setCampaignFilters(prev => ({
        ...prev,
        page: 1,
        filters,
      }));

      setCreativeList([]);
    }
  }, [filters]);

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI ? { key: 'unified-creative-list-for-report', campaignFilters, setCreativeList } : null,
    payload => creativeService.getUnifiedCreativeList(payload.campaignFilters, { silent: true }),
    {
      onSuccess: res => {
        const modifiedData = (res?.searchUnifiedCreatives?.content as UnifiedCreativeProjection[]) || [];
        setCreativeList(prev => (campaignFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const totalCount = data?.searchUnifiedCreatives.totalCount ?? 0;

  const hasNextPage = totalCount > creativeList.length;

  const handleSearch = (search?: string) => {
    setCampaignFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating && hasNextPage) {
      setCampaignFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list: creativeList,
    loading: isLoading || isValidating,
    hasNextPage,
    handleSearch,
    handleScroll,
  };
};

export default useUnifiedCreativeListForReport;
