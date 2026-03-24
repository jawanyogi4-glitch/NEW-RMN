import unionBy from 'lodash/unionBy';
import isEqual from 'lodash/isEqual';
import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { SearchUnifiedAdItemsQueryVariables, UnifiedAdItemCriteria, UnifiedAdItemProjection } from 'types';
import UnifiedAdItemService from '@/services/unified-ad-items/unified-ad-items.service';

type TUnifiedAdItemList = {
  filters?: UnifiedAdItemCriteria;
  invokeAPI?: boolean;
};

const useUnifiedAdItemListForReport = (options: TUnifiedAdItemList = {}) => {
  const { filters = {}, invokeAPI } = options;
  const prevFiltersRef = useRef(filters);

  const adItemService = useMemo(() => new UnifiedAdItemService(), []);
  const [adItemList, setAdItemList] = useState<UnifiedAdItemProjection[]>([]);

  const [campaignFilters, setCampaignFilters] = useState<SearchUnifiedAdItemsQueryVariables>({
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

      setAdItemList([]);
    }
  }, [filters]);

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI ? { key: 'unified-ad-item-list-for-report', campaignFilters, setAdItemList } : null,
    payload => adItemService.getUnifiedAdItemsList(payload.campaignFilters, { silent: true }),
    {
      onSuccess: res => {
        const modifiedData = (res?.searchUnifiedAdItems?.content as UnifiedAdItemProjection[]) || [];
        setAdItemList(prev => (campaignFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const totalCount = data?.searchUnifiedAdItems.totalCount ?? 0;

  const hasNextPage = totalCount > adItemList.length;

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
    list: adItemList,
    loading: isLoading || isValidating,
    hasNextPage,
    handleSearch,
    handleScroll,
  };
};

export default useUnifiedAdItemListForReport;
