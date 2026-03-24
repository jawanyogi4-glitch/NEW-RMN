import { Chip, ColumnDef, createColumnHelper, StatusChip, Typography } from 'shyftlabs-dsl';
import { AdItemMappingForSharedWallet, SharedWalletHistory } from 'types';
import ROUTES from '@/common/routes';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { LabelToolTip } from '@/components/tooltip';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';

export const getSharedWalletLinkedAdColumns = () => {
  const columnHelper = createColumnHelper<AdItemMappingForSharedWallet>();
  const columns: ColumnDef<AdItemMappingForSharedWallet, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Ad Item Name',
      cell: ({ getValue, row }) => (
        <LabelToolTip label={getValue()} url={`${ROUTES.AD_ITEM.BASE}/${row.original.id}`} />
      ),
    }),
    columnHelper.accessor('id', {
      header: 'Ad Item ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertiser Name',
      cell: ({ getValue }) => <Typography>{getValue()}</Typography>,
    }),
    columnHelper.accessor('advertiserId', {
      header: 'Advertiser ID',
      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      cell: ({ getValue, row: { original } }) => <StatusChip label={getValue()} isLive={!!original.isLive} />,
    }),
    columnHelper.accessor('adSpent', {
      header: 'Total Ad Spend',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="$0" />,
    }),
    columnHelper.accessor('initialBudget', {
      header: 'Initial Budget',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="$0" />,
    }),
    columnHelper.accessor('totalBudget', {
      header: 'Total Budget',
      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip fallback="$0" />,
    }),
  );
  return columns;
};

export const getSharedWalletTransactionLogColumns = () => {
  const columnHelper = createColumnHelper<SharedWalletHistory>();
  const columns: ColumnDef<SharedWalletHistory, any>[] = [];
  columns.push(
    columnHelper.accessor('createdAt', {
      header: 'Date & Time Stamp',
      enableSorting: false,

      cell: ({ getValue }) => <DateTime hideTime date={getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />,
    }),
    columnHelper.accessor('sourceAdItemId', {
      header: 'Source Ad Item ID',
      enableSorting: false,

      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('sourceAdItemName', {
      header: 'Source Ad Item Name',
      enableSorting: false,

      cell: ({ getValue, row }) => (
        <LabelToolTip label={getValue()} url={`${ROUTES.AD_ITEM.BASE}/${row.original.sourceAdItemId}`} />
      ),
    }),
    columnHelper.accessor('destAdItemId', {
      header: 'Destination Ad Item ID',
      enableSorting: false,

      cell: ({ getValue }) => <Chip label={getValue()} disabled />,
    }),
    columnHelper.accessor('destAdItemName', {
      header: 'Destination Ad Item Name',
      enableSorting: false,

      cell: ({ getValue, row }) => (
        <LabelToolTip label={getValue()} url={`${ROUTES.AD_ITEM.BASE}/${row.original.destAdItemId}`} />
      ),
    }),
    columnHelper.accessor('amountTransferred', {
      header: 'Amount Transferred',
      enableSorting: false,

      cell: ({ getValue }) => <NumericHelper value={getValue()} showTooltip />,
    }),
  );
  return columns;
};

export const sanitizeAmount = (value: string | number): number => {
  if (value === '' || value === null || value === undefined) return 0;
  if (typeof value === 'number') return value;
  return Number(value.replace(/,/g, ''));
};
