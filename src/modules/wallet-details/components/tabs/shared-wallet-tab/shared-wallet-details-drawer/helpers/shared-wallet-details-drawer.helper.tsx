import {
  Chip,
  type ChipIntent,
  ColumnDef,
  createColumnHelper,
  HyperLink,
  NumericDisplay,
  Typography,
} from 'carter-dsl';
import { AdItemMappingForSharedWallet, SharedWalletHistory, StatusType } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import { toTitleCase } from '@/common/helpers';
import ROUTES from '@/common/routes';
import DateTime from '@/components/data-grid/date-time/date-time.component';

export const getStatusChipIntent = (status?: string | null): ChipIntent => {
  switch (status) {
    case StatusType.Active:
      return 'positive';
    case StatusType.Inactive:
      return 'inactive';
    case StatusType.Completed:
      return 'neutral';
    case StatusType.Paused:
      return 'warning';
    case StatusType.Draft:
      return 'warning';
    default:
      return 'neutral';
  }
};

export const getLinkedAdItemColumns = () => {
  const columnHelper = createColumnHelper<AdItemMappingForSharedWallet>();
  const columns: ColumnDef<AdItemMappingForSharedWallet, any>[] = [
    columnHelper.accessor('name', {
      header: 'Ad Item Name',
      cell: ({ getValue, row }) => (
        <HyperLink href={`${ROUTES.AD_ITEM.BASE}/${row.original.id}`} variant="body-medium" length={30}>
          {getValue() ?? ''}
        </HyperLink>
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item ID',
      cell: ({ getValue }) => <Chip label={getValue() ?? '--'} intent="neutral" size="small" />,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
      cell: ({ getValue }) => (
        <Typography variant="body-medium" length={30}>
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('advertiserId', {
      header: 'Advertiser ID',
      cell: ({ getValue }) => <Chip label={getValue() ?? '--'} intent="neutral" size="small" />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ getValue }) => (
        <Chip label={toTitleCase(getValue() ?? '')} intent={getStatusChipIntent(getValue())} size="small" />
      ),
    }),
    columnHelper.accessor('adSpent', {
      header: 'Total Ad Spend',
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="$0" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.accessor('initialBudget', {
      header: 'Initial Budget',
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="$0" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.accessor('totalBudget', {
      header: 'Total Budget',
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="$0" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
  ];
  return columns;
};

export const getTransactionLogColumns = () => {
  const columnHelper = createColumnHelper<SharedWalletHistory>();
  const columns: ColumnDef<SharedWalletHistory, any>[] = [
    columnHelper.accessor('createdAt', {
      header: 'Date & Time Stamp',
      enableSorting: false,
      cell: ({ getValue }) =>
        getValue() ? <DateTime hideTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} /> : '--',
    }),
    columnHelper.accessor('sourceAdItemId', {
      header: 'Source Ad Item ID',
      enableSorting: false,
      cell: ({ getValue }) => <Chip label={getValue() ?? '--'} intent="neutral" size="small" />,
    }),
    columnHelper.accessor('sourceAdItemName', {
      header: 'Source Ad Item Name',
      enableSorting: false,
      cell: ({ getValue, row }) => (
        <HyperLink href={`${ROUTES.AD_ITEM.BASE}/${row.original.sourceAdItemId}`} variant="body-medium" length={30}>
          {getValue() ?? ''}
        </HyperLink>
      ),
    }),
    columnHelper.accessor('destAdItemId', {
      header: 'Destination Ad Item ID',
      enableSorting: false,
      cell: ({ getValue }) => <Chip label={getValue() ?? '--'} intent="neutral" size="small" />,
    }),
    columnHelper.accessor('destAdItemName', {
      header: 'Destination Ad Item Name',
      enableSorting: false,
      cell: ({ getValue, row }) => (
        <HyperLink href={`${ROUTES.AD_ITEM.BASE}/${row.original.destAdItemId}`} variant="body-medium" length={30}>
          {getValue() ?? ''}
        </HyperLink>
      ),
    }),
    columnHelper.accessor('amountTransferred', {
      header: 'Amount Transferred',
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="$0" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
  ];
  return columns;
};
