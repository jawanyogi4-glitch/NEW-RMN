import { useMemo, useState } from 'react';
import {
  AdItem,
  AdItemTargetingPerformance,
  AdItemTargetingPerformanceByIdQueryVariables,
  PerformanceMatchingType,
  TargetingPerfDimension,
  TargetingPerfGroupByType,
} from 'types';
import useSWR from 'swr';

import AdItemPerformanceService from '@/services/ad-item/ad-item-performance.service';
import useFeatureFlag from '@/common/hooks/feature-flag.hook';
import {
  AD_ITEM_KEYWORD_PERFORMANCE_GROUP_BY_OPTIONS,
  TARGETING_PERFORMANCE_TYPE_OPTIONS,
} from '@/common/picker-options';
import { isTargetedPerfDimension } from '../bid-multiplier/bid-multiplier-row.helper';
import {
  getAdItemTargetingPerformanceKeywordColumns,
  getHeatmapDataForAdItemTargetingPerformance,
} from './ad-item-targeting-performance-common.helper';
import { useCreativesListForAdItemTargetingPerformance } from './ad-item-creatives-targeting-performance.helper';
import useBidMultiplierTargetingPerformance from './use-bid-multiplier-targeting-performance.helper';
import {
  KEYWORD_TARGETING_PERFORMANCE_SWR_KEYS,
  mutateAdItemTargetingPerformanceByKeys,
} from './ad-item-targeting-performance-mutate.helper';

type UpdateCreativeIds<T> = T extends { filters?: infer F }
  ? Omit<T, 'filters'> & {
      filters: F extends object
        ? Omit<F, 'creativeIds'> & {
            creativeIds?: { label: string; value: string }[];
          }
        : never;
    }
  : T;

export type AdItemPerformanceQueryVariables = UpdateCreativeIds<AdItemTargetingPerformanceByIdQueryVariables>;

const useAdItemKeywordTargetingPerformance = ({ adItem }: { adItem: AdItem }) => {
  const adItemPerformanceService = useMemo(() => new AdItemPerformanceService(), []);
  const { enableBidMultiplier } = useFeatureFlag();

  const [targetingPerfDimension, setTargetingPerfDimension] = useState<TargetingPerfDimension>(
    TargetingPerfDimension.KeywordTargeted,
  );

  const creativeConfigs = useCreativesListForAdItemTargetingPerformance({
    adItemIds: adItem?.id ? [adItem.id] : undefined,
  });

  const listInitialFilters: AdItemPerformanceQueryVariables = {
    pageNumber: 1,
    pageSize: 10,
    filters: {
      adItemId: adItem.id as string,
      targetingPerfDimension: targetingPerfDimension,
    },
    sort: '-totalImpressions',
  };

  const [listFilters, setListFilters] = useState<AdItemPerformanceQueryVariables>({
    ...listInitialFilters,
    filters: {
      ...listInitialFilters.filters,
      targetingPerfGroupByType: TargetingPerfGroupByType.Keyword,
    },
  });

  const showBidMultiplierListing =
    enableBidMultiplier &&
    isTargetedPerfDimension(targetingPerfDimension) &&
    !listFilters?.filters.targetingPerfGroupByType;

  const handleKeywordTypeChange = (value: TargetingPerfDimension) => {
    setTargetingPerfDimension(value);
    setListFilters({
      ...listInitialFilters,
      filters: {
        ...listInitialFilters.filters,
        targetingPerfDimension: value,
      },
    });
  };

  const { data: overviewData, isLoading: isLoadingKeywordOverview } = useSWR(
    {
      key: 'keyword-targeting-data-overview',
      variables: { id: adItem.id, targetingPerfDimension: targetingPerfDimension },
    },
    payload => adItemPerformanceService.getAdItemTargetingPerformanceOverview(payload.variables),
  );

  const { data: heatmapData, isLoading: isLoadingHeatmap } = useSWR(
    {
      key: 'keyword-targeting-heatmap-performance',
      id: adItem.id,
      targetingPerfDimension: targetingPerfDimension,
      additionalFilters: listFilters.filters,
    },
    payload =>
      adItemPerformanceService.getAdItemTargetingPerformanceById({
        pageNumber: 1,
        pageSize: 10,
        sort: '-totalImpressions',
        filters: {
          ...payload.additionalFilters,
          creativeIds: payload.additionalFilters?.creativeIds?.map(item => item.value),
          adItemId: payload.id as string,
          targetingPerfDimension: payload.targetingPerfDimension,
        },
      }),
  );

  const { data: listData, isLoading: isLoadingList } = useSWR(
    {
      key: 'keyword-targeting-performance-list',
      variables: listFilters,
      targetingPerfDimension: targetingPerfDimension,
    },
    payload =>
      adItemPerformanceService.getAdItemTargetingPerformanceById({
        ...payload.variables,
        filters: {
          ...payload.variables.filters,
          creativeIds: payload.variables?.filters?.creativeIds?.map(item => item.value),
        },
      }),
  );

  const listContent = useMemo(
    () =>
      (listData?.adItemTargetingPerformanceById.content ?? []).filter(
        (row): row is AdItemTargetingPerformance => !!row,
      ),
    [listData?.adItemTargetingPerformanceById.content],
  );

  const bidMultiplier = useBidMultiplierTargetingPerformance({
    adItem,
    targetingPerfDimension,
    listFilters: listFilters.filters,
    listData: listContent,
  });

  const columns = useMemo(
    () =>
      getAdItemTargetingPerformanceKeywordColumns({
        showBidMultiplier: showBidMultiplierListing,
        adItem,
      }),
    [showBidMultiplierListing, adItem],
  );

  const handleSearch = (search?: string) => {
    setListFilters(prev => ({
      ...prev,
      pageNumber: 1,
      filters: {
        ...prev.filters,
        search,
      },
    }));
  };

  const handleMatchingTypeChange = (matchingType?: PerformanceMatchingType) => {
    setListFilters(prev => ({
      ...prev,
      pageNumber: 1,
      filters: {
        ...prev.filters,
        matchingType,
      },
    }));
  };

  const handleCreativeSelect = (value?: { label: string; value: string }[]) => {
    setListFilters(prev => ({
      ...prev,
      pageNumber: 1,
      filters: {
        ...prev.filters,
        creativeIds: value?.length ? value : undefined,
      },
    }));
  };

  const handleGroupByChange = (selected?: Record<'label' | 'value', string>) => {
    setListFilters(prev => ({
      ...prev,
      pageNumber: 1,
      filters: {
        ...prev.filters,
        targetingPerfGroupByType: selected?.value as TargetingPerfGroupByType,
      },
    }));
  };

  const handlePagination = (pageNumber: number, pageSize: number, sort: Array<{ desc: boolean; id: string }>) => {
    const sortBy = sort[0]?.id;
    const sortType = sort[0]?.desc ? '-' : '+';
    setListFilters(prev => ({
      ...prev,
      pageNumber,
      pageSize,
      sort: sortBy && sortType ? `${sortType}${sortBy}` : undefined,
    }));
  };

  return {
    perfDimensions: {
      activeType: targetingPerfDimension,
      handleChange: handleKeywordTypeChange,
    },
    overview: {
      loading: isLoadingKeywordOverview,
      data: overviewData?.adItemTargetingPerformanceOverviewById,
    },
    heatmap: {
      loading: isLoadingHeatmap,
      data: getHeatmapDataForAdItemTargetingPerformance(heatmapData),
    },
    filters: {
      search: {
        value: listFilters.filters?.search,
        onChange: handleSearch,
      },
      matchingType: {
        selected: TARGETING_PERFORMANCE_TYPE_OPTIONS.find(item => item.value === listFilters.filters?.matchingType),
        onChange: handleMatchingTypeChange,
      },
      groupBy: {
        selected: AD_ITEM_KEYWORD_PERFORMANCE_GROUP_BY_OPTIONS.find(
          item => item.value === listFilters.filters?.targetingPerfGroupByType,
        ),
        options: AD_ITEM_KEYWORD_PERFORMANCE_GROUP_BY_OPTIONS,
        onChange: handleGroupByChange,
      },
      creatives: {
        selected: listFilters.filters?.creativeIds,
        onChange: handleCreativeSelect,
        ...creativeConfigs,
      },
    },
    list: {
      filters: listFilters,
      loading: isLoadingList,
      columns,
      data: bidMultiplier.tableData,
      swrKey: 'keyword-targeting-performance-list',
      showBidMultiplierListing,
      pagination: {
        pageNo: listFilters.pageNumber ?? 1,
        pageSize: listFilters.pageSize ?? 10,
        totalCount: listData?.adItemTargetingPerformanceById.totalCount ?? 0,
        sort: listFilters.sort ? [{ id: listFilters.sort.slice(1), desc: listFilters.sort[0] === '-' }] : undefined,
      },
      handlePagination,
    },
    bidMultiplier,
    refetchAll: () => mutateAdItemTargetingPerformanceByKeys(KEYWORD_TARGETING_PERFORMANCE_SWR_KEYS),
  };
};

export default useAdItemKeywordTargetingPerformance;
