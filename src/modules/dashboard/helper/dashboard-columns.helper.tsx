import { ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { AdvertiserPerformance, DashboardCampaignPerformance, ProductPerformance, StatusType } from 'types';
import Image from 'next/image';
import ROUTES from '@/common/routes';
import { LabelToolTip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { getCompletedRemainingDays, getSpendPortion, numericHelper } from '@/common/helpers';
import DataTracker from '@/components/data-grid/data-tracker/data-tracker.component';
import productStyles from '../styles/components/widgets/top-products.module.scss';
import { InventoryPerformanceTable } from './inventory-performance.helper';

export const getTopCampaignColumns = ({ isPublisher }: { isPublisher?: boolean }) => {
  const columnHelper = createColumnHelper<DashboardCampaignPerformance>();
  const columns: ColumnDef<DashboardCampaignPerformance, any>[] = [];
  columns.push(
    columnHelper.accessor('advertiserName', {
      header: 'Brand',
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,

      enableSorting: false,
    }),
    columnHelper.accessor('name', {
      header: 'Campaign',
      cell: ({ getValue, row }) => (
        <LabelToolTip
          label={getValue()}
          url={`${ROUTES.CAMPAIGN.BASE}/${row.original.id}`}
          trimLength={20}
          testId="campaign-name-cell"
        />
      ),
      enableSorting: false,
    }),
    columnHelper.display({
      header: 'Status',
      cell: () => <StatusChip label={StatusType.Active} />,

      enableSorting: false,
    }),
    columnHelper.display({
      header: 'Time Elapsed',

      enableSorting: false,
      cell: ({ row }) => {
        const { completed, difference, diffType } = getCompletedRemainingDays({
          startDate: row.original?.startDate,
          endDate: row.original?.endDate,
        });
        return <DataTracker startValue={Math.max(completed, 0)} endValue={difference} postText={diffType} />;
      },
    }),
    columnHelper.display({
      header: 'Ad Spend / Total Budget',

      enableSorting: false,
      cell: ({ row }) => (
        <DataTracker
          startValue={row.original?.overallAdSpend}
          endValue={row.original?.totalBudget}
          tooltipProps={{
            isVisible: ({ percentage }) => percentage >= 80,
            title: '80% or more of the budget is consumed',
            type: 'warning',
          }}
          valueFormatter={value =>
            numericHelper(value ?? 0, { append: '$', shorten: true, trimTo: 2, includeZero: true })
          }
        />
      ),
    }),
    columnHelper.accessor('adRevenue', {
      header: 'Revenue',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />,

      enableSorting: false,
    }),
    columnHelper.accessor('roas', {
      header: 'ROAS',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,

      enableSorting: false,
    }),
  );
  if (isPublisher) {
    columns.push(
      columnHelper.accessor('cpm', {
        header: 'CPM',
        cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,

        enableSorting: false,
      }),
    );
  }
  columns.push(
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,

      enableSorting: false,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,

      enableSorting: false,
    }),
  );
  return columns;
};

export const getTopAdvertisersColumns = ({ total }: { total: number }) => {
  const columnHelper = createColumnHelper<AdvertiserPerformance>();
  const columns: ColumnDef<AdvertiserPerformance, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Brand',

      enableSorting: false,
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
  );
  columns.push({
    id: 'inStoreRevenue',
    header: 'Order Channel',
    columns: [
      columnHelper.accessor('inStoreRevenue', {
        header: 'In-Store',

        enableSorting: false,
        cell: ({ row }) => <NumericHelper value={row.original.inStoreRevenue} fallback="$0" showTooltip />,
      }),
      columnHelper.accessor('onlineRevenue', {
        header: 'Online',

        enableSorting: false,
        cell: ({ row }) => <NumericHelper value={row.original.onlineRevenue} fallback="$0" showTooltip />,
      }),
    ],
  });
  columns.push(
    columnHelper.display({
      header: 'Portion',

      enableSorting: false,
      cell: ({ row }) => (
        <NumericHelper
          value={getSpendPortion({ total, value: Number(row.original.overallAdSpend ?? 0) })}
          mode="percentage"
        />
      ),
    }),
    columnHelper.accessor('overallAdSpend', {
      header: 'Spend',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
  );
  return columns;
};

export const getTopProductsColumns = () => {
  const columnHelper = createColumnHelper<ProductPerformance>();
  const columns: ColumnDef<ProductPerformance, any>[] = [];
  columns.push(
    columnHelper.display({
      id: 'name',
      header: 'Name',
      enableSorting: false,
      cell: ({ row }) => (
        <div className={productStyles.product_card}>
          <Image width={36} height={36} src={row.original.thumbnail ?? ''} alt="Product Img" />
          <div className={productStyles.product_info}>
            <LabelToolTip label={row.original.name ?? ''} />
            <p className={productStyles.advertiser_name}>{row.original.advertiserName}</p>
          </div>
        </div>
      ),
    }),
    {
      id: 'onlineRevenue',
      header: 'Total Ad Generated Revenue',
      columns: [
        columnHelper.accessor('onlineRevenue', {
          header: 'Online Revenue',
          enableSorting: false,
          cell: ({ row }) => <NumericHelper value={row.original.onlineRevenue} showTooltip />,
        }),
        columnHelper.accessor('inStoreRevenue', {
          header: 'In-Store Revenue',
          enableSorting: false,
          cell: ({ row }) => <NumericHelper value={row.original.inStoreRevenue} showTooltip />,
        }),
      ],
    },
    {
      id: 'eComRevenue',
      header: 'Total GMV',
      columns: [
        columnHelper.accessor('totalEComRevenue', {
          header: 'Total eCom Revenue',
          enableSorting: false,
          cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
        }),
      ],
    },
  );
  return columns;
};

export const getInventoryPerformanceColumns = () => {
  const columnHelper = createColumnHelper<InventoryPerformanceTable>();
  const columns: ColumnDef<InventoryPerformanceTable, any>[] = [];
  columns.push(
    columnHelper.accessor('label', {
      header: 'Ad Unit',
      enableSorting: true,
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('request', {
      header: 'Request',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('fillRate', {
      header: 'Fill Rate',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="percentage" />,
    }),
    columnHelper.accessor('cpm', {
      header: 'Avg CPM',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="percentage" />,
    }),
    columnHelper.accessor('avgAdItemBid', {
      header: 'Avg Ad Item Bid',
      enableSorting: true,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
  );
  return columns;
};
