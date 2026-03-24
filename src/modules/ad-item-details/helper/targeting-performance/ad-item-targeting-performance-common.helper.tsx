import { ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { AdItemTargetingPerformance, AdItemTargetingPerformanceByIdQuery, Maybe, PerformanceMatchingType } from 'types';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';

export const getAdItemTargetingPerformanceCommonColumns = () => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const columns: ColumnDef<AdItemTargetingPerformance, any>[] = [
    columnHelper.accessor('creativeIds', {
      header: 'Creative ID',
      enableSorting: true,
      cell: ({ row: { original } }) => (
        <TableMoreItem options={(original.creativeIds ?? []).map(item => ({ label: item }))} />
      ),
    }),
    columnHelper.accessor('creativeNames', {
      header: 'Creative Name',
      enableSorting: true,
      cell: ({ row: { original } }) => (
        <TableMoreItem options={(original.creativeNames ?? []).map(item => ({ label: item }))} />
      ),
    }),
    columnHelper.accessor('matchingType', {
      header: 'Targeting Type',
      enableSorting: false,
      cell: ({ getValue }) => {
        const isAdItemTargeting = getValue() === PerformanceMatchingType.AdItem;
        return (
          <StatusChip
            label={isAdItemTargeting ? 'Ad Item' : 'Creative'}
            variant={isAdItemTargeting ? 'pending' : 'active'}
          />
        );
      },
    }),
    columnHelper.accessor('adRevenue', {
      header: 'Ad Revenue',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="currency" />,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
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

export const getAdItemTargetingPerformanceKeywordColumns = () => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const columns: ColumnDef<AdItemTargetingPerformance, any>[] = getAdItemTargetingPerformanceCommonColumns();
  columns.unshift(
    columnHelper.accessor('name', {
      header: 'Keyword Name',
      cell: ({ row: { original } }) => <TableMoreItem options={(original.name ?? []).map(item => ({ label: item }))} />,
    }),
  );
  return columns;
};

export const getAdItemTargetingPerformanceCategoryColumns = () => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const columns: ColumnDef<AdItemTargetingPerformance, any>[] = getAdItemTargetingPerformanceCommonColumns();
  columns.unshift(
    columnHelper.accessor('name', {
      header: 'Category Name',
      cell: ({ row: { original } }) => <TableMoreItem options={(original.name ?? []).map(item => ({ label: item }))} />,
    }),
  );
  return columns;
};

export const getAdItemTargetingPerformanceAdTagColumns = () => {
  const columnHelper = createColumnHelper<AdItemTargetingPerformance>();
  const columns: ColumnDef<AdItemTargetingPerformance, any>[] = getAdItemTargetingPerformanceCommonColumns();
  columns.unshift(
    columnHelper.accessor('name', {
      header: 'Ad Tag Name',
      cell: ({ row: { original } }) => <TableMoreItem options={(original.name ?? []).map(item => ({ label: item }))} />,
    }),
  );
  return columns;
};

export const getHeatmapDataForAdItemTargetingPerformance = (
  data: Maybe<AdItemTargetingPerformanceByIdQuery> | undefined,
) => {
  if (data?.adItemTargetingPerformanceById?.content) {
    return (
      data.adItemTargetingPerformanceById.content?.map(item => ({
        name: item?.name?.join(',') ?? '',
        value: item?.totalImpressions ?? 0,
        percentage: `${item?.sharePercentageTotalImpressions?.toString() || 0}%`,
        matchingType: item?.matchingType,
      })) ?? []
    );
  }
  return [];
};
