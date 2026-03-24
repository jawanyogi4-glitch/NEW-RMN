import unionBy from 'lodash/unionBy';
import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { Deal, SearchDealsQueryVariables } from 'types';
import UnifiedDealService from '@/services/unified-deal/unified-deal.service';

type TUnifiedDealListForReport = {
  invokeAPI?: boolean;
};

const useUnifiedDealListForReport = (options: TUnifiedDealListForReport = {}) => {
  const { invokeAPI } = options;

  const unifiedDealService = useMemo(() => new UnifiedDealService(), []);
  const [dealList, setDealList] = useState<{ id: string }[]>([]);

  const [filters, setFilters] = useState<SearchDealsQueryVariables>({
    page: 1,
    pageSize: 10,
  });

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI ? { key: 'offsite-deal-list-for-report', filters, setDealList } : null,
    payload => unifiedDealService.getDealList(payload.filters, { silent: true }),
    {
      onSuccess: res => {
        const modifiedData = ((res?.searchDeals?.content as Deal[]) || []).map(item => ({ id: item.dealId as string }));
        setDealList(prev => (filters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const totalCount = data?.searchDeals?.totalCount ?? 0;

  const hasNextPage = totalCount > dealList.length;

  const handleSearch = (search?: string) => {
    setFilters(prev => ({
      ...prev,
      page: 1,
      search,
    }));
  };

  const handleScroll = () => {
    if (!isLoading && !isValidating && hasNextPage) {
      setFilters(prev => ({
        ...prev,
        page: Number(prev.page) + 1,
      }));
    }
  };

  return {
    list: dealList,
    loading: isLoading || isValidating,
    hasNextPage,
    handleSearch,
    handleScroll,
  };
};

export default useUnifiedDealListForReport;
