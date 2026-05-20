import { useState, useMemo, useCallback } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { Campaign, CampaignFilters, CampaignsQueryVariables } from 'types';
import CampaignService from '@/services/campaign/campaign.service';

const useCampaignExportData = () => {
  const campaignService = useMemo(() => new CampaignService(), []);
  const [selectAllLoading, setSelectAllLoading] = useState(false);

  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [campaignFilters, setCampaignFilters] = useState<CampaignsQueryVariables>({
    page: 1,
    pageSize: 10,
    filters: {},
  });

  const {
    data,
    isLoading,
    error,
    mutate: getAllCampaign,
  } = useSWR(
    { key: 'campaign-list-for-bulk-export', campaignFilters, setCampaigns },
    payload => campaignService.getAllCampaign(payload.campaignFilters, { silent: true }),
    {
      onSuccess: response => {
        const newList = (response?.content as Campaign[]) || [];
        setCampaigns(prev => (campaignFilters.page === 1 ? newList : unionBy(prev, newList, 'id')));
      },
    },
  );

  const handleFilterChange = (filters: CampaignFilters) => {
    setCampaignFilters(prev => ({
      ...prev,
      page: 1,
      filters: {
        ...prev.filters,
        ...filters,
      },
    }));
  };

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
    if (!isLoading && Number(data?.totalCount) > campaigns.length) {
      setCampaignFilters(prev => ({ ...prev, page: Number(prev.page) + 1 }));
    }
  };

  const fetchAllCampaigns = useCallback(async (): Promise<Campaign[]> => {
    const total = Number(data?.totalCount ?? 0);
    if (total === 0) return [];
    setSelectAllLoading(true);
    try {
      const response = await campaignService.getAllCampaign(
        { ...campaignFilters, page: 1, pageSize: total },
        { silent: true },
      );
      const allItems = (response?.content as Campaign[]) || [];
      return allItems;
    } catch {
      return campaigns;
    } finally {
      setSelectAllLoading(false);
    }
  }, [data?.totalCount, campaignFilters, campaignService, campaigns]);

  return {
    campaigns,
    loading: isLoading,
    selectAllLoading,
    error,
    totalCount: Number(data?.totalCount ?? 0),
    hasNexPage: Number(data?.totalCount) > campaigns.length,
    refetch: getAllCampaign,
    handleSearch,
    handleScroll,
    handleFilterChange,
    fetchAllCampaigns,
  };
};

export default useCampaignExportData;
