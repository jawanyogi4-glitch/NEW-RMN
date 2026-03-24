import { useState, useMemo } from 'react';
import useSWR from 'swr';

import { unionBy } from 'lodash';
import { AdItem, Campaign } from 'types';
import { Moment } from 'moment';
import AdItemService from '@/services/ad-item/ad-item.service';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { ExportState } from '../container/campaign-export.container';

interface UseAdItemsExportDataProps {
  campaignIds?: Campaign[];
  advertiserIds?: AdvertiserDropDownItem[];
  selectedDate: { startDate: Moment | null; endDate: Moment | null };
  exportState: ExportState;
  onExportStateChange: (state: Partial<ExportState>) => void;
}

const useAdItemsExportData = ({
  campaignIds,
  advertiserIds,
  selectedDate,
  exportState,
  onExportStateChange,
}: UseAdItemsExportDataProps) => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const [adItems, setAdItems] = useState<AdItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [pagination, setPagination] = useState({
    pageNo: 1,
    pageSize: 10,
  });

  const { isLoading, mutate } = useSWR(
    { key: 'adItemList', pagination, advertiserIds, campaignIds, selectedDate, searchQuery },
    payload => {
      const { pagination, advertiserIds, campaignIds, selectedDate, searchQuery } = payload;
      const startDateFilter = selectedDate.startDate ? selectedDate.startDate?.utc() : undefined;
      const endDateFilter = selectedDate.endDate ? selectedDate.endDate?.utc() : undefined;
      return adItemService.getAdItems(
        {
          page: Number(pagination.pageNo),
          pageSize: Number(pagination.pageSize),
          filters: {
            ...(campaignIds?.length && {
              campaignIds: campaignIds?.map((item: Campaign) => String(item.id)),
            }),
            ...(advertiserIds?.length && {
              advertiserIds: advertiserIds?.map((item: AdvertiserDropDownItem) => item.value),
            }),
            search: searchQuery,
            startDateFilter,
            endDateFilter,
          },
        },
        { silent: true },
      );
    },
    {
      onSuccess: res => {
        const modifiedData = (res?.data?.adItems?.content as AdItem[]) || [];
        setAdItems(prev => (pagination.pageNo === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
        setTotalCount(res?.data?.adItems?.totalCount || 0);
      },
    },
  );

  const handleAddAdItems = (adItems: AdItem[]) => {
    onExportStateChange({ selectedAdItems: adItems });
  };

  const handleRemoveAdItem = (adItemId: string) => {
    onExportStateChange({
      selectedAdItems: exportState.selectedAdItems.filter(data => data.id !== adItemId),
    });
  };

  const handleAdItemSearchChange = (search?: string) => {
    setSearchQuery(search || '');
    setPagination({ pageNo: 1, pageSize: 10 });
  };

  const handleAdItemScroll = () => {
    if (!isLoading && totalCount > adItems.length) {
      setPagination(prev => ({ ...prev, pageNo: prev.pageNo + 1 }));
    }
  };

  const removeFilter = () => {
    setAdItems([]);
    setTotalCount(0);
    onExportStateChange({
      selectedAdItems: [],
      ...(exportState.filterCreativesByAdItems && { selectedCreatives: [] }),
    });
    setPagination({
      pageNo: 1,
      pageSize: 10,
    });
  };

  return {
    adItems,
    loading: isLoading,
    totalCount,
    searchQuery: searchQuery,
    refetch: mutate,
    handleAddAdItems,
    handleRemoveAdItem,
    handleAdItemSearchChange,
    handleAdItemScroll,
    removeFilter,
  };
};

export default useAdItemsExportData;
