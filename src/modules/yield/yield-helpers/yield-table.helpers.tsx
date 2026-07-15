import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import {
  YieldGroupStatusType,
  YieldGroupAdvertisersPerformance,
  YieldGroupPerformance,
  YieldGroupResource,
  YieldInventoryAdTagPerformance,
  YieldSspPerformance,
  YieldGroupAdTagsResponse,
} from 'types';
import { useRouter } from 'next/router';
import { toTitleCase } from '@/common/helpers';
import MoreMenu, { MenuItemProps } from '@/components/menu/menu.component';
import ROUTES from '@/common/routes';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import LabelToolTip from '@/components/tooltip/label-tooltip/label-tooltip.component';
export const getTopAdvertisersColumnsYield = () => {
  const columnHelper = createColumnHelper<YieldGroupAdvertisersPerformance>();
  const columns: ColumnDef<YieldGroupAdvertisersPerformance, any>[] = [];

  columns.push(
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',

      enableSorting: false,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    // columnHelper.accessor('shareOfTotalImpressions', {
    //   header: 'Share of Total Impressions',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    // }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Total Spend',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    // columnHelper.accessor('shareOfTotalSpend', {
    //   header: 'Share of Total Spend',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    // }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  return columns;
};

export const getTopPerformingColumnsYield = () => {
  const columnHelper = createColumnHelper<YieldGroupPerformance>();
  const columns: ColumnDef<YieldGroupPerformance, any>[] = [];
  columns.push(
    columnHelper.accessor('yieldGroupName', {
      header: 'Yield Groups Name',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={30}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',
      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  return columns;
};

export const getTopSSP = () => {
  const columnHelper = createColumnHelper<YieldSspPerformance>();
  const columns: ColumnDef<YieldSspPerformance, any>[] = [];
  columns.push(
    columnHelper.accessor('sspName', {
      header: 'SSP Name',

      enableSorting: false,
    }),
    // columnHelper.accessor('shareOfTotalImpressions', {
    //   header: 'Share of Total Impressions',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    // }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),

    columnHelper.accessor('eCPM', {
      header: 'eCPM',

      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
    // columnHelper.accessor('shareOfTotalSpend', {
    //   header: 'Share of Total Spend',

    //   enableSorting: false,
    //   cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    // }),
  );
  return columns;
};

export const getInventoryColumnsYield = () => {
  const columnHelper = createColumnHelper<YieldInventoryAdTagPerformance>();
  const columns: ColumnDef<YieldInventoryAdTagPerformance, any>[] = [];

  columns.push(
    columnHelper.accessor('adTag', {
      header: 'Ad Tag Name',

      enableSorting: false,
      cell: ({ getValue }) => toTitleCase(getValue()),
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Impressions',

      enableSorting: false,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Clicks',

      enableSorting: false,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',

      enableSorting: false,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Ad Spend',

      enableSorting: false,
    }),

    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  return columns;
};

export const getYieldListColumns = ({
  hasEditAccess,
  onStatusClick,
}: {
  hasEditAccess?: boolean;
  onStatusClick?: (row: any, status: string) => {};
}) => {
  const columnHelper = createColumnHelper<YieldGroupResource>();
  const columns: ColumnDef<YieldGroupResource, any>[] = [];
  const router = useRouter();
  columns.push(
    columnHelper.accessor('id', {
      header: 'YG.ID',
      enableSorting: true,
    }),
    columnHelper.accessor('name', {
      header: 'Yield Group Name',
      enableSorting: true,
      cell: ({ row }) => (
        <LabelToolTip
          label={row.original.name as string}
          trimLength={20}
          url={`${ROUTES.YIELD.DETAILS}/${row.original.id}`}
        />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: ({ getValue }) => <StatusChip label={getValue()} />,
    }),
    columnHelper.accessor('bidType', {
      header: 'Type',
      enableSorting: false,
    }),
    columnHelper.accessor('adType', {
      header: 'Ad Type',
      enableSorting: false,
      cell: ({ getValue }) => toTitleCase(getValue()),
    }),
    columnHelper.accessor('linkedAdSlots', {
      header: 'Ad Tags',
      enableSorting: false,
      cell: ({ getValue }) => <TableMoreItem options={getValue() ?? []} dataKey="name" />,
    }),
    columnHelper.display({
      id: 'targeting',
      header: 'Targeting',
      enableSorting: false,
      cell: ({ row }) => {
        const hasTargeting =
          row.original.keywords?.length ||
          row.original.pageCategoryMapping?.length ||
          row.original.cohortMapping?.length;

        return <StatusChip label={hasTargeting ? 'Enabled' : 'Disabled'} />;
      },
    }),
    columnHelper.accessor('linkedSSPs', {
      header: 'Linked SSPs',
      enableSorting: false,
      cell: ({ getValue }) => <TableMoreItem options={getValue() ?? []} dataKey="type" />,
    }),
    columnHelper.accessor('numAdsRequested', {
      header: 'Bid Requests Sent',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('numAdsReturned', {
      header: 'Bid Responses Received',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('fillRate', {
      header: 'Fill Rate',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('bidsWon', {
      header: 'Bids Won',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('numImpressions', {
      header: 'Total Impressions',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('renderRate', {
      header: 'Render Rate',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('numClicks', {
      header: 'Total Clicks',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Total Ad Spend',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
    columnHelper.accessor('eCPC', {
      header: 'eCPC',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="currency" />,
    }),
  );
  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Options',
        cell: ({ row: { original: row } }) => (
          <MoreMenu
            options={[
              {
                label: 'Edit ',
                onClick: () => {
                  router.push(`${ROUTES.YIELD.EDIT}/${row.id}`);
                },
              },
              {
                label: `${row.status === YieldGroupStatusType.Active ? 'Disable ' : 'Enable '}`,
                apply: () => (
                  <Typography
                    color={
                      row.status === YieldGroupStatusType.Active ? carterColors['red-700'] : carterColors['green-700']
                    }
                  >
                    {row.status === YieldGroupStatusType.Active ? 'Disable ' : 'Enable '}
                  </Typography>
                ),
                onClick: () => {
                  if (onStatusClick) {
                    onStatusClick(
                      row,
                      row.status === YieldGroupStatusType.Active
                        ? YieldGroupStatusType.Inactive
                        : YieldGroupStatusType.Active,
                    );
                  }
                },
              },
            ]}
          />
        ),
      }),
    );
  }
  return columns;
};

type TGetYieldAdTagOptions = {
  hasFullAccess?: boolean;
  handleUnlinkClick: (row: YieldGroupAdTagsResponse) => void;
};

export const getYieldIdAdTagsColumns = (options: TGetYieldAdTagOptions) => {
  const { hasFullAccess, handleUnlinkClick } = options;
  const columnHelper = createColumnHelper<YieldGroupAdTagsResponse>();
  const columns: ColumnDef<YieldGroupAdTagsResponse, any>[] = [];

  columns.push(
    columnHelper.accessor('id', {
      header: 'ID',
      enableSorting: false,
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('adTag', {
      header: 'Name',
      enableSorting: false,
    }),
    columnHelper.accessor('isLinked', {
      header: 'Status',
      cell: info => (
        <StatusChip label={info.getValue() ? YieldGroupStatusType.Active : YieldGroupStatusType.Inactive} />
      ),
      enableSorting: false,
    }),
    columnHelper.accessor('totalRequests', {
      header: 'Bid Requests Sent',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('totalResponses', {
      header: 'Bid Responses Received',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('fillRate', {
      header: 'Fill Rate',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('bidsWon', {
      header: 'Bids Won',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('totalImpressions', {
      header: 'Total Impressions',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('renderRate', {
      header: 'Render Rate',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalClicks', {
      header: 'Total Clicks',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" />,
    }),
    columnHelper.accessor('ctr', {
      header: 'CTR',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" />,
    }),
    columnHelper.accessor('totalAdSpend', {
      header: 'Total Ad Spend',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('eCPM', {
      header: 'eCPM',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
    columnHelper.accessor('eCPC', {
      header: 'eCPC',
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
  );
  if (hasFullAccess) {
    columns.push(
      columnHelper.display({
        header: 'Options',
        cell: ({ row: { original } }) => {
          const options: Array<MenuItemProps> = [];
          if (original.isLinked) {
            options.push({
              label: 'Unlink Ad Tag',
              apply: label => <Typography color={carterColors['red-500']}>{label}</Typography>,
              onClick: () => handleUnlinkClick(original),
            });
          }
          return <MoreMenu options={options} fallback="--" />;
        },
      }),
    );
  }
  return columns;
};
