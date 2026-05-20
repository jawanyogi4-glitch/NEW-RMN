import { carterColors, Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { AdItem, AdItemType, GoalType, StatusType } from 'types';
import { AD_ITEM_SIZE, DATE_FORMAT, DYNAMIC_APPROVAL_TOOLTIP } from '@/common/constants';
import {
  formatNumberWithSuffix,
  getBudgetConsumptionWarning,
  getCompletedRemainingDays,
  toTitleCase,
} from '@/common/helpers';
import { AD_PRIORITY, GOAL_OPTIONS } from '@/common/picker-options';
import ROUTES from '@/common/routes';
import DataTracker from '@/components/data-grid/data-tracker/data-tracker.component';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import ItemWithWarning from '@/components/item-with-warning/item-with-warning.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import { getAdItemOptions } from '@/modules/campaign/helpers/campaign-navigation.helper';
import MoreMenu from '@/components/menu/menu.component';
import { DatabaseZapIcon } from '@/lib/icons';

type TLinkedAdItemColumns = {
  hasEditAccess?: boolean;
  onEditClick: (adItem: AdItem) => void;
  onDuplicateClick: (adItem: AdItem) => void;
  onSuspendClick: (adItem: AdItem) => void;
  onStatusClick: (adItem: AdItem) => void;
  onViewClick: (adItem: AdItem) => void;
  isPublisher?: boolean;
  isSharedWalletEnabled?: boolean;
};

export const getLinkedAdItemColumns = (options: TLinkedAdItemColumns) => {
  const {
    onEditClick,
    onDuplicateClick,
    onSuspendClick,
    onStatusClick,
    onViewClick,
    hasEditAccess,
    isPublisher,
    isSharedWalletEnabled,
  } = options;
  const columnHelper = createColumnHelper<AdItem>();
  const columns: ColumnDef<AdItem, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      cell: ({ row }) => (
        <LabelToolTip
          label={row.original.name as string}
          trimLength={20}
          url={`${ROUTES.AD_ITEM.BASE}/${row.original.id}`}
        />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ getValue, row }) => (
        <StatusChip
          label={getValue()}
          isLive={!!row.original.isLive}
          tooltip={
            !row.original.isCreativeAvailable && row.original.status === StatusType.Draft
              ? 'The draft is incomplete. Please continue to fill it in'
              : ''
          }
          {...(!!row.original?.underReview && {
            icon: <DatabaseZapIcon size={20} style={{ marginTop: 8 }} color={carterColors['yellow-700']} />,
            tooltip: DYNAMIC_APPROVAL_TOOLTIP.AD_ITEM,
          })}
        />
      ),
    }),
    columnHelper.display({
      header: 'Time Elapsed',
      enableSorting: false,
      cell: ({ row }) => {
        const { completed, difference, diffType } = getCompletedRemainingDays({
          startDate: row.original.startDate,
          endDate: row.original.endDate,
        });
        return <DataTracker startValue={Math.max(completed, 0)} endValue={difference} postText={diffType} />;
      },
    }),
    columnHelper.display({
      header: 'Ad Spend / Total Budget',
      enableSorting: false,
      cell: ({ row }) => (
        <DataTracker
          startValue={row.original?.adSpent}
          endValue={row.original?.totalBudget}
          tooltipProps={{
            isVisible: ({ percentage }) => percentage >= 80,
            title: '80% or more of the budget is consumed',
            type: 'warning',
          }}
          valueFormatter={value => `$${formatNumberWithSuffix(value as number, 2)}`}
        />
      ),
    }),
    columnHelper.accessor('ownerName', {
      header: 'Owner',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={20}>{getValue()}</Typography>,
    }),
    columnHelper.accessor('ownerRoleType', {
      header: 'Owner Role',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{toTitleCase(getValue())}</Typography>,
    }),
    columnHelper.accessor('type', {
      header: 'Ad Item Type',
      cell: ({ getValue }) => <Typography>{toTitleCase(getValue())}</Typography>,
    }),
    columnHelper.accessor('walletName', {
      header: 'Wallet Name',
      enableSorting: false,
      cell: ({ getValue }) => <Typography trimLength={30}>{getValue() ?? '--'}</Typography>,
    }),
  );

  if (isSharedWalletEnabled) {
    columns.push(
      columnHelper.accessor('sharedWalletName', {
        header: 'Shared Wallet Name',
        enableSorting: false,
        cell: ({ getValue }) => <Typography trimLength={30}>{getValue() ?? '--'}</Typography>,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('goalType', {
      header: 'Bidding Strategy',
      enableSorting: true,
      cell: ({ getValue }) => <Typography>{GOAL_OPTIONS[getValue() as GoalType].label}</Typography>,
    }),
    columnHelper.accessor('maxBidAmount', {
      header: () => <RoundingTooltip>Max Bid Amount</RoundingTooltip>,
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
    }),
    columnHelper.accessor('goalTarget', {
      header: () => <RoundingTooltip>Goal Target</RoundingTooltip>,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />,
    }),
    columnHelper.accessor('adSize', {
      header: 'Creative Size',
      enableSorting: false,
      cell: ({ row }) => (
        <TableMoreItem
          options={
            row.original.adSize?.map(item => ({
              label: row.original.type !== AdItemType.Display ? (AD_ITEM_SIZE as any)[row.original.type as any] : item,
            })) ?? []
          }
        />
      ),
    }),
    columnHelper.accessor('priority', {
      header: 'Priority',
      cell: ({ getValue }) => <Typography>{AD_PRIORITY[Math.max(0, getValue() - 1)]}</Typography>,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ getValue }) => <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ getValue }) => (
        <DateTime date={getValue()} hideTime dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} roundOff />
      ),
    }),
    columnHelper.accessor('totalBudget', {
      header: () => <RoundingTooltip>Total Budget</RoundingTooltip>,
      cell: ({ getValue, row }) => (
        <ItemWithWarning
          label={<NumericHelper value={getValue()} showTooltip />}
          warning={getBudgetConsumptionWarning(row.original)}
        />
      ),
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Ad Spend</RoundingTooltip>,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />,
    }),
    columnHelper.accessor('adRevenue', {
      header: () => <RoundingTooltip>Ad Revenue</RoundingTooltip>,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" mode="currency" />,
    }),
    columnHelper.accessor('impressions', {
      header: 'Impressions',
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('clicks', {
      header: 'Clicks',
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="none" showTooltip />,
    }),
    columnHelper.accessor('ctr', {
      header: () => <RoundingTooltip>CTR</RoundingTooltip>,
      cell: ({ getValue }) => <NumericHelper value={getValue()} mode="percentage" showTooltip />,
    }),
  );

  if (isPublisher) {
    columns.push(
      columnHelper.accessor('cpm', {
        header: () => <RoundingTooltip>Avg CPM</RoundingTooltip>,
        cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
      }),
    );
  }
  columns.push(
    columnHelper.accessor('cpc', {
      header: () => <RoundingTooltip>Avg CPC</RoundingTooltip>,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="--" />,
    }),
  );
  columns.push(
    columnHelper.accessor('roas', {
      header: () => <RoundingTooltip>ROAS</RoundingTooltip>,
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip mode="none" fallback="--" />,
    }),
    columnHelper.display({
      header: 'Options',
      enableSorting: false,
      cell: ({ row: { original: row } }) => {
        const options = getAdItemOptions(row, {
          onDuplicateClick,
          onEditClick,
          onStatusClick,
          onSuspendClick,
          onViewClick,
          hasEditPermission: hasEditAccess,
          isAdvertiser: !isPublisher,
        });
        return <MoreMenu options={options} />;
      },
    }),
  );

  return columns;
};
