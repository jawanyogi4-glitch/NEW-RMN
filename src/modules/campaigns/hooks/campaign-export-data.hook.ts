import { useState, useMemo } from 'react';
import useSWR from 'swr';
import unionBy from 'lodash/unionBy';
import { Campaign, CampaignFilters, CampaignsQueryVariables } from 'types';
import CampaignService from '@/services/campaign/campaign.service';

const useCampaignExportData = () => {
  const campaignService = useMemo(() => new CampaignService(), []);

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

  return {
    campaigns,
    loading: isLoading,
    error,
    hasNexPage: Number(data?.totalCount) > campaigns.length,
    refetch: getAllCampaign,
    handleSearch,
    handleScroll,
    handleFilterChange,
  };
};

export default useCampaignExportData;
