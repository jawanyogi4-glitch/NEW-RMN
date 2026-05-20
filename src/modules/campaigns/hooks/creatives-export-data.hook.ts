import { useState, useMemo, useCallback } from 'react';
import useSWR from 'swr';
import { Campaign, Creative } from 'types';
import { unionBy } from 'lodash';
import { Moment } from 'moment';
import CreativeService from '@/services/creative/creative.service';
import { AdvertiserDropDownItem } from '@/types/advertiser';
import { DATE_FORMAT } from '@/common/constants';
import { ExportState } from '../container/campaign-export.container';

interface UseCreativesExportDataProps {
  campaignIds?: Campaign[];
  advertiserIds?: AdvertiserDropDownItem[];
  selectedDate: { startDate: Moment | null; endDate: Moment | null };
  exportState: ExportState;
  onExportStateChange: (state: Partial<ExportState>) => void;
}

const useCreativesExportData = ({
  campaignIds,
  advertiserIds,
  selectedDate,
  exportState,
  onExportStateChange,
}: UseCreativesExportDataProps) => {
  const creativeService = useMemo(() => new CreativeService(), []);
  const [creatives, setCreatives] = useState<Creative[]>([]);
  const [selectAllLoading, setSelectAllLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState<string | undefined>(undefined);
  const [pagination, setPagination] = useState({
    pageNo: 1,
    pageSize: 40,
  });

  const { isLoading, isValidating, mutate, data } = useSWR(
    { key: 'creative-list', pagination, exportState, campaignIds, advertiserIds, selectedDate, searchQuery },
    payload => {
      const { pagination, exportState, campaignIds, advertiserIds, selectedDate, searchQuery: search } = payload;
      const startDateFilter = selectedDate.startDate
        ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const endDateFilter = selectedDate.endDate
        ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      return creativeService.getCreatives({
        page: Number(pagination.pageNo),
        pageSize: Number(pagination.pageSize),
        filters: {
          ...(campaignIds?.length && {
            campaignIds: campaignIds?.map((item: Campaign) => String(item.id)),
          }),
          ...(exportState.filterCreativesByAdItems && {
            adItemIds: exportState.selectedAdItems.map(data => data.id) as string[],
          }),
          ...(advertiserIds?.length && {
            advertiserIds: advertiserIds?.map((item: AdvertiserDropDownItem) => item.value),
          }),
          search,
          startDateFilter,
          endDateFilter,
        },
      });
    },
    {
      onSuccess: res => {
        const modifiedData = (res?.content as Creative[]) || [];
        setCreatives(prev => (pagination.pageNo === 1 ? modifiedData : unionBy(prev, modifiedData, 'id')));
      },
    },
  );

  const totalCount = Number(data?.totalCount || 0);

  const handleAddCreatives = (creatives: Creative[]) => {
    onExportStateChange({ selectedCreatives: creatives });
  };

  const handleRemoveCreative = (creativeId: string) => {
    onExportStateChange({
      selectedCreatives: exportState.selectedCreatives.filter(data => data.id !== creativeId),
    });
  };

  const handleCreativeSearchChange = (search?: string) => {
    setSearchQuery(search || '');
    setPagination({ pageNo: 1, pageSize: 40 });
  };

  const handleCreativeScroll = () => {
    if (!isLoading && !isValidating && totalCount > creatives.length) {
      setPagination(prev => ({ ...prev, pageNo: prev.pageNo + 1 }));
    }
  };

  const removeFilter = () => {
    setCreatives([]);
    onExportStateChange({ selectedCreatives: [] });
    setPagination({
      pageNo: 1,
      pageSize: 40,
    });
  };

  const fetchAllCreatives = useCallback(async (): Promise<Creative[]> => {
    if (totalCount === 0) return [];
    setSelectAllLoading(true);
    try {
      const startDateFilter = selectedDate.startDate
        ? selectedDate.startDate.clone().startOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const endDateFilter = selectedDate.endDate
        ? selectedDate.endDate.clone().endOf('day').format(DATE_FORMAT.DEFAULT_DATE_TIME)
        : undefined;
      const response = await creativeService.getCreatives({
        page: 1,
        pageSize: totalCount,
        filters: {
          ...(campaignIds?.length && {
            campaignIds: campaignIds?.map((item: Campaign) => String(item.id)),
          }),
          ...(exportState.filterCreativesByAdItems && {
            adItemIds: exportState.selectedAdItems.map(data => data.id) as string[],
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
      });
      const allItems = (response?.content as Creative[]) || [];
      return allItems;
    } catch {
      return creatives;
    } finally {
      setSelectAllLoading(false);
    }
  }, [totalCount, campaignIds, advertiserIds, selectedDate, searchQuery, exportState, creativeService, creatives]);

  return {
    creatives,
    loading: isLoading || isValidating,
    selectAllLoading,
    totalCount,
    searchQuery: searchQuery,
    refetch: mutate,
    handleAddCreatives,
    handleRemoveCreative,
    handleCreativeSearchChange,
    handleCreativeScroll,
    removeFilter,
    fetchAllCreatives,
  };
};

export default useCreativesExportData;
