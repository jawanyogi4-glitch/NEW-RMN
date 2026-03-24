import unionBy from 'lodash/unionBy';
import isEqual from 'lodash/isEqual';
import { useEffect, useMemo, useRef, useState } from 'react';
import useSWR from 'swr';
import { GetUnifiedCampaignsQueryVariables, UnifiedCampaign, UnifiedCampaignFilters } from 'types';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

type TUnifiedCampaignListOptions = {
  filters?: UnifiedCampaignFilters;
  invokeAPI?: boolean;
};

const useUnifiedCampaignListForReport = (options: TUnifiedCampaignListOptions = {}) => {
  const { filters = {}, invokeAPI } = options;
  const prevFiltersRef = useRef(filters);

  const campaignService = useMemo(() => new UnifiedCampaignService(), []);
  const [campaignList, setCampaignList] = useState<UnifiedCampaign[]>([]);

  const [campaignFilters, setCampaignFilters] = useState<GetUnifiedCampaignsQueryVariables>({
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

      setCampaignList([]);
    }
  }, [filters]);

  const { data, isLoading, isValidating } = useSWR(
    invokeAPI ? { key: 'unified-campaign-list-for-report', campaignFilters, setCampaignList } : null,
    payload => campaignService.getUnifiedCampaigns(payload.campaignFilters, { silent: true }),
    {
      onSuccess: res => {
        const modifiedData = (res?.content as UnifiedCampaign[]) || [];
        setCampaignList(prev => (campaignFilters.page === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const totalCount = data?.totalCount ?? 0;

  const hasNextPage = totalCount > campaignList.length;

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
    list: campaignList,
    loading: isLoading || isValidating,
    hasNextPage,
    handleSearch,
    handleScroll,
  };
};

export default useUnifiedCampaignListForReport;
