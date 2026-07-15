import { useState, useMemo, useCallback } from 'react';
import useSWR from 'swr';

import { unionBy } from 'lodash';
import { AdItem, Campaign } from 'types';
import { Moment } from 'moment';
import AdItemService from '@/services/ad-item/ad-item.service';
import { DATE_FORMAT } from '@/common/constants';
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
  const [selectAllLoading, setSelectAllLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState<string | undefined>(undefined);
  const [pagination, setPagination] = useState({
    pageNo: 1,
    pageSize: 10,
  });

  const { isLoading, mutate } = useSWR(
    { key: 'adItemList', pagination, advertiserIds, campaignIds, selectedDate, searchQuery },
    payload => {
      const { pagination, advertiserIds, campaignIds, selectedDate, searchQuery: search } = payload;
      const startDateFilter = selectedDate.startDate
        ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const endDateFilter = selectedDate.endDate
        ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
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
            search,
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
    setSearchQuery(search);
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

  const fetchAllAdItems = useCallback(async (): Promise<AdItem[]> => {
    if (totalCount === 0) return [];
    setSelectAllLoading(true);
    try {
      const startDateFilter = selectedDate.startDate
        ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const endDateFilter = selectedDate.endDate
        ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const response = await adItemService.getAdItems(
        {
          page: 1,
          pageSize: totalCount,
          filters: {
            ...(campaignIds?.length && {
              campaignIds: campaignIds?.map((item: Campaign) => String(item.id)),
            }),
            ...(advertiserIds?.length && {
              advertiserIds: advertiserIds?.map((item: AdvertiserDropDownItem) => item.value),
            }),
            ...(searchQuery && {
              search: searchQuery,
            }),
            startDateFilter,
            endDateFilter,
          },
        },
        { silent: true },
      );
      const allItems = (response?.data?.adItems?.content as AdItem[]) || [];
      return allItems;
    } catch {
      return adItems;
    } finally {
      setSelectAllLoading(false);
    }
  }, [totalCount, campaignIds, advertiserIds, selectedDate, searchQuery, adItemService, adItems]);

  return {
    adItems,
    loading: isLoading,
    selectAllLoading,
    totalCount,
    searchQuery: searchQuery,
    refetch: mutate,
    handleAddAdItems,
    handleRemoveAdItem,
    handleAdItemSearchChange,
    handleAdItemScroll,
    removeFilter,
    fetchAllAdItems,
  };
};

export default useAdItemsExportData;
