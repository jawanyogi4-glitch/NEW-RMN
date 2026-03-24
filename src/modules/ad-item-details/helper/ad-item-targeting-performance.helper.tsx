import { useEffect, useMemo, useState } from 'react';
import {
  AdItem,
  AdItemAdTagTargetingPerformanceByIdQueryVariables,
  AdItemKeywordTargetingPerformanceByIdQueryVariables,
  AdItemPageCategoryPerformanceByIdQueryVariables,
  PageCategoryType,
  AdItemPerformanceAdTag,
  AdItemPerformanceKeyword,
  AdItemPerformancePageCategory,
} from 'types';
import useSWR from 'swr';
import { ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { keywordMapper, KeywordTypeCustom, pageCategoryTypeOptions } from '@/common/constants';
import useUser from '@/contexts/user-data/user-data.hook';
import AdItemService from '@/services/ad-item/ad-item.service';

import NumericHelper from '@/components/numeric-helper/numeric-helper.component';

const getCommonColumns = () => {
  const columnHelper = createColumnHelper<
    AdItemPerformancePageCategory | AdItemPerformanceKeyword | AdItemPerformanceAdTag
  >();
  const columns: ColumnDef<AdItemPerformancePageCategory | AdItemPerformanceKeyword | AdItemPerformanceAdTag, any>[] = [
    columnHelper.accessor('sharePercentageTotalImpressions', {
      header: 'Share of Total Impressions',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="percentage" />,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Total Impressions',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Total Clicks',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'Avg CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="percentage" />,
    }),
    columnHelper.accessor('avgPosition', {
      header: 'Avg Position',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('avgBid', {
      header: 'Avg Bid',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('totalAdSpent', {
      header: 'Total Ad Spend',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
  ];
  return columns;
};

const getTargetingPerformanceCategoryColumns = () => {
  const columnHelper = createColumnHelper<AdItemPerformancePageCategory>();
  const columns: ColumnDef<AdItemPerformancePageCategory, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Category Name',

      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    ...(getCommonColumns() as ColumnDef<AdItemPerformancePageCategory, any>[]),
  );
  return columns;
};

const getTargetingPerformanceKeywordColumns = () => {
  const columnHelper = createColumnHelper<AdItemPerformanceKeyword>();
  const columns: ColumnDef<AdItemPerformanceKeyword, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Keyword Name',

      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    ...(getCommonColumns() as ColumnDef<AdItemPerformanceKeyword, any>[]),
  );
  return columns;
};

const getTargetingPerformanceAdTagColumns = () => {
  const columnHelper = createColumnHelper<AdItemPerformanceAdTag>();
  const columns: ColumnDef<AdItemPerformanceAdTag, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Ad Tags selects in Ad Item',

      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    ...(getCommonColumns() as ColumnDef<AdItemPerformanceAdTag, any>[]),
  );
  return columns;
};

const useAdItemTargetingPerformance = ({ adItem }: { adItem: AdItem }) => {
  const adItemService = useMemo(() => new AdItemService(), []);
  const { isPublisher } = useUser();

  const [accordionStatus, setAccordionStatus] = useState<Record<'category' | 'keyword' | 'adTag', boolean>>({
    category: false,
    keyword: false,
    adTag: false,
  });

  const availablePageCategoryTypeOptions = pageCategoryTypeOptions
    .filter(option => (isPublisher ? true : !option.isOnlyPublisher))
    .map(option => ({
      label: option.label,
      value: option.value,
    }));

  const [selectedKeywordType, setSelectedKeywordType] = useState<KeywordTypeCustom>();

  useEffect(() => {
    if (!selectedKeywordType) {
      setSelectedKeywordType(availablePageCategoryTypeOptions[0].value);
    }
  }, [availablePageCategoryTypeOptions]);

  const [categoryDataFilters, setCategoryDataFilters] = useState<AdItemPageCategoryPerformanceByIdQueryVariables>({
    id: adItem?.id || '',
    type: PageCategoryType.Targeted,
    page: 1,
    pageSize: 10,
    sort: '-totalImpressions',
  });

  const [keywordDataFilters, setKeywordDataFilters] = useState<
    Omit<AdItemKeywordTargetingPerformanceByIdQueryVariables, 'id'>
  >({ page: 1, pageSize: 10, sort: '-totalImpressions' });

  const [adTagDataFilters, setAdTagDataFilters] = useState<
    Omit<AdItemAdTagTargetingPerformanceByIdQueryVariables, 'id'>
  >({ page: 1, pageSize: 10, sort: '-totalImpressions' });

  // Determine if we should fetch category or keyword data based on selection
  const isCategoryType = useMemo(() => {
    return (
      selectedKeywordType === KeywordTypeCustom.USER_SEARCHED_CATEGORIES ||
      selectedKeywordType === KeywordTypeCustom.TARGETED_CATEGORIES
    );
  }, [selectedKeywordType]);

  const {
    data: categoryData,
    isLoading: isLoadingCategoryPerformance,
    isValidating: isValidatingCategoryPerformance,
  } = useSWR(
    {
      key: 'category-performance',
      id: adItem?.id,
      filters: categoryDataFilters,
      blockAPI: !accordionStatus.category || !isCategoryType,
      type: selectedKeywordType,
    },
    payload => {
      return payload.id && !payload.blockAPI
        ? adItemService.getPageCategoryPerformanceById(
            {
              ...payload.filters,
              id: payload.id,
              type:
                payload.type === KeywordTypeCustom.USER_SEARCHED_CATEGORIES
                  ? PageCategoryType.UserSearched
                  : PageCategoryType.Targeted,
            },
            { silent: true },
          )
        : undefined;
    },
  );

  const {
    data: keywordData,
    isLoading: isLoadingKeywordPerformance,
    isValidating: isValidatingKeywordPerformance,
  } = useSWR(
    {
      key: 'keyword-performance',
      id: adItem?.id,
      filters: keywordDataFilters,
      blockAPI: !accordionStatus.category || isCategoryType,
      type: selectedKeywordType,
    },
    payload =>
      payload.id && !payload.blockAPI
        ? adItemService.getKeywordPerformanceById(
            {
              id: payload.id,
              ...payload.filters,
              type: keywordMapper[payload.type as KeywordTypeCustom],
            },
            { silent: true },
          )
        : undefined,
  );

  const {
    data: adTagData,
    isLoading: isLoadingAdTagPerformance,
    isValidating: isValidatingAdTagPerformance,
  } = useSWR(
    { key: 'ad-tag-performance', id: adItem?.id, filters: adTagDataFilters, blockAPI: !accordionStatus.adTag },
    payload =>
      payload.id && !payload.blockAPI
        ? adItemService.getAdTagTargetingPerformanceById({ id: payload.id, ...payload.filters }, { silent: true })
        : undefined,
  );

  const {
    data: categoryDataChart,
    isLoading: isLoadingCategoryPerformanceChart,
    isValidating: isValidatingCategoryPerformanceChart,
  } = useSWR(
    {
      key: 'category-performance-chart',
      id: adItem?.id,
      blockAPI: !accordionStatus.category || !isCategoryType,
      type: selectedKeywordType,
    },
    payload => {
      return payload.id && !payload.blockAPI
        ? adItemService.getPageCategoryPerformanceById(
            {
              id: payload.id,
              page: 1,
              pageSize: 5,
              sort: '-totalImpressions',
              type:
                payload.type === KeywordTypeCustom.USER_SEARCHED_CATEGORIES
                  ? PageCategoryType.UserSearched
                  : PageCategoryType.Targeted,
            },
            { silent: true },
          )
        : undefined;
    },
  );

  const {
    data: keywordDataChart,
    isLoading: isLoadingKeywordPerformanceChart,
    isValidating: isValidatingKeywordPerformanceChart,
  } = useSWR(
    {
      key: 'keyword-performance-chart',
      id: adItem?.id,
      blockAPI: !accordionStatus.category || isCategoryType,
      type: selectedKeywordType,
    },
    payload =>
      payload.id && !payload.blockAPI
        ? adItemService.getKeywordPerformanceById(
            {
              id: payload.id,
              page: 1,
              pageSize: 5,
              sort: '-totalImpressions',
              type: keywordMapper[payload.type as KeywordTypeCustom],
            },
            { silent: true },
          )
        : undefined,
  );

  const categoryColumns = getTargetingPerformanceCategoryColumns();
  const keywordColumns = getTargetingPerformanceKeywordColumns();
  const adTagColumns = getTargetingPerformanceAdTagColumns();

  const chartData = useMemo(() => {
    if (isCategoryType) {
      return (
        categoryDataChart?.adItemPageCategoryPerformanceById.content.map(item => ({
          name: item.name?.replace(/^\d+\s*-\s*/, '') || '',
          value: item.sharePercentageTotalImpressions || 0,
        })) || []
      );
    } else {
      return (
        keywordDataChart?.adItemKeywordPerformanceById.content.map(item => ({
          name: item.name || '',
          value: item.sharePercentageTotalImpressions || 0,
        })) || []
      );
    }
  }, [isCategoryType, categoryDataChart, keywordDataChart]);

  const onAccordionClick = (type: 'category' | 'keyword' | 'adTag') => {
    setAccordionStatus(prev => ({
      ...prev,
      [type]: !prev[type],
    }));
  };

  const handleKeywordTypeChange = (value: KeywordTypeCustom) => {
    setSelectedKeywordType(value);
    setCategoryDataFilters(prev => ({
      ...prev,
      page: 1,
    }));
    setKeywordDataFilters(prev => ({
      ...prev,
      page: 1,
    }));
  };

  const handleCategoryPagination = (page: number, pageSize: number, sort: any) => {
    setCategoryDataFilters(prev => ({
      ...prev,
      page,
      pageSize,
      ...((sort?.[0]?.id || sort?.[0]?.desc) && { sort: `${sort?.[0]?.desc ? '-' : '+'}${sort?.[0]?.id}` }),
    }));
  };

  const handleKeywordPagination = (page: number, pageSize: number, sort: any) => {
    setKeywordDataFilters(prev => ({
      ...prev,
      page,
      pageSize,
      ...((sort?.[0]?.id || sort?.[0]?.desc) && { sort: `${sort?.[0]?.desc ? '-' : '+'}${sort?.[0]?.id}` }),
    }));
  };

  const handleAdTagPagination = (page: number, pageSize: number, sort: any) => {
    setAdTagDataFilters(prev => ({
      ...prev,
      page,
      pageSize,
      ...((sort?.[0]?.id || sort?.[0]?.desc) && { sort: `${sort?.[0]?.desc ? '-' : '+'}${sort?.[0]?.id}` }),
    }));
  };

  return {
    selectedKeywordType,
    handleKeywordTypeChange,
    availablePageCategoryTypeOptions,
    onAccordionClick,
    isCategoryType,
    chart: {
      data: chartData,
      loading:
        isLoadingKeywordPerformanceChart ||
        isValidatingKeywordPerformanceChart ||
        isLoadingCategoryPerformanceChart ||
        isValidatingCategoryPerformanceChart,
    },
    categoryTable: {
      columns: categoryColumns,
      loading: isLoadingCategoryPerformance || isValidatingCategoryPerformance,
      data: categoryData?.adItemPageCategoryPerformanceById.content ?? [],
      pagination: {
        pageNo: Number(categoryDataFilters.page),
        pageSize: Number(categoryDataFilters.pageSize),
        totalCount: Number(categoryData?.adItemPageCategoryPerformanceById.totalCount),
      },
      handlePagination: handleCategoryPagination,
    },
    keywordTable: {
      columns: keywordColumns,
      loading: isLoadingKeywordPerformance || isValidatingKeywordPerformance,
      data: keywordData?.adItemKeywordPerformanceById?.content ?? [],
      pagination: {
        pageNo: Number(keywordDataFilters.page),
        pageSize: Number(keywordDataFilters.pageSize),
        totalCount: Number(keywordData?.adItemKeywordPerformanceById?.totalCount),
      },
      handlePagination: handleKeywordPagination,
    },
    adTagTable: {
      columns: adTagColumns,
      loading: isLoadingAdTagPerformance || isValidatingAdTagPerformance,
      data: adTagData?.adItemAdTagTargetingPerformanceById?.content ?? [],
      pagination: {
        pageNo: Number(adTagDataFilters.page),
        pageSize: Number(adTagDataFilters.pageSize),
        totalCount: Number(adTagData?.adItemAdTagTargetingPerformanceById?.totalCount),
      },
      handlePagination: handleAdTagPagination,
    },
  };
};

export default useAdItemTargetingPerformance;
