import { Button, Chip, ColumnDef, StatusChip, Typography, createColumnHelper } from 'shyftlabs-dsl';
import { CcInvoice } from 'types';
import { DATE_FORMAT } from '@/common/constants';
import { convertToTitleCase } from '@/common/helpers';
import { DownloadIcon } from '@/lib/icons';
import ROUTES from '@/common/routes';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { LabelToolTip } from '@/components/tooltip';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { CircularProgress } from '@/lib/material-ui';

export type WalletInvoicesColumnsOptions = {
  downloadInvoice: (invoice: CcInvoice) => void;
  downloadingInvoice: string | null;
};

export const getWalletInvoicesColumns = (options: WalletInvoicesColumnsOptions) => {
  const { downloadInvoice, downloadingInvoice } = options;
  const columnHelper = createColumnHelper<CcInvoice>();
  const cols: ColumnDef<CcInvoice, any>[] = [
    columnHelper.accessor('walletName', {
      header: 'Wallet Name',
      enableSorting: true,
      cell: info => {
        const name = info.getValue() || '—';
        const id = info.row.original.walletId;
        return <LabelToolTip trimLength={30} label={name} url={id ? `${ROUTES.WALLET.BASE}/${id}` : undefined} />;
      },
    }),
    columnHelper.accessor('walletId', {
      header: 'Wallet ID',
      enableSorting: false,
      cell: info => <Chip label={String(info.getValue())} disabled />,
    }),
    columnHelper.accessor('userName', {
      header: 'User',
      enableSorting: false,
      cell: info => <Typography>{info.getValue() || '—'}</Typography>,
    }),
    columnHelper.accessor('amount', {
      header: 'Amount Added',
      enableSorting: true,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} showTooltip />,
    }),
    columnHelper.accessor('paymentDate', {
      header: 'Payment Date',
      enableSorting: true,
      cell: info => (
        <DateTime date={info.getValue() as string | undefined} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
      ),
    }),
    columnHelper.accessor('paymentMethod', {
      header: 'Payment Method',
      enableSorting: false,
      cell: info => <Typography>{info.getValue() ? convertToTitleCase(info.getValue()) : '—'}</Typography>,
    }),
    columnHelper.accessor('fileName', {
      header: 'File Name',
      enableSorting: false,
      cell: info => <Typography trimLength={30}>{info.getValue() || '—'}</Typography>,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: info => <StatusChip label={info.getValue() || '—'} />,
    }),
    columnHelper.display({
      id: 'download',
      header: 'Download',
      enableSorting: false,
      cell: ({ row }) => {
        const busy = downloadingInvoice === row.original.invoiceNumber;
        if (busy) {
          return <CircularProgress size={16} />;
        }
        return (
          <Button
            aria-label="Download invoice PDF"
            disabled={!row.original.downloadable}
            onClick={() => downloadInvoice(row.original)}
            icon={<DownloadIcon />}
            variant="text-only"
          />
        );
      },
    }),
  ];
  return cols;
};
