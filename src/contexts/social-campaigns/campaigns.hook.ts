import { useMemo, useState } from 'react';
import useSWR from 'swr';
import { unionBy } from 'lodash';
import { ParentCompanyDropdownItem } from '@/types/parent-company';
import UnifiedCampaignService from '@/services/unified-campaigns/unified-campaigns.service';

export const useSocialCampaignForDropdown = () => {
  const [activePage, setActivePage] = useState<number>(1);
  const [searchText, setSearchText] = useState<string>();
  const socialCampaignService = useMemo(() => new UnifiedCampaignService(), []);
  const [campaignList, setCampaignList] = useState<ParentCompanyDropdownItem[]>([]);

  const { data, isLoading, isValidating } = useSWR(
    {
      key: 'campaignList',
      page: activePage,
      name: searchText,
      setCampaignList,
      filters: {
        search: '',
      },
      sort: '+name',
    },
    payload =>
    socialCampaignService.getUnifiedCampaigns(
        {
          page: payload.page,
          pageSize: 20,
          filters: {
            ...payload.filters,
          },
          sort: payload.sort || '+name',
        },
        { silent: true },
      ),
    {
      onSuccess: res => {
        const content = res?.content;
        if (content?.length) {
          const modifiedData = content.map(item => ({
            label: item?.name,
            value: item?.id as string,
            id: item?.id as string,
          }));
          setCampaignList(prev => (activePage === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
        }
      },
    },
  );

  const handleSearch = (text?: string) => {
    if (searchText !== text) {
      setCampaignList([]);
      setActivePage(1);
      setSearchText(text);
    }
  };

  const handleScroll = () => {
    const totalRecords = Number(data?.totalCount);
    const currentRecords = campaignList?.length;
    if (currentRecords < totalRecords) {
      setActivePage(prev => prev + 1);
    }
  };

  return {
    campaignList,
    isLoading: isLoading || isValidating,
    totalCount: Number(data?.totalCount),
    handleSearch,
    handleScroll,
  };
};
