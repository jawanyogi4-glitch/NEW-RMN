import { Button, Chip, Typography } from 'carter-dsl';
import { ColumnDef, createColumnHelper, StatusChip } from 'shyftlabs-dsl';
import { CcInvoice } from 'types';
import { CircularProgress } from '@/lib/material-ui';
import { DownloadIcon, UploadIcon } from '@/lib/icons';
import { DATE_FORMAT } from '@/common/constants';
import ROUTES from '@/common/routes';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import { LabelToolTip } from '@/components/tooltip';
import { toTitleCase } from '@/common/helpers';
import DateTimeParser from '@/lib/date-time-parser';
import ccStyles from '../components/cc-invoices/cc-invoices.module.scss';

export const getInvoicePaymentDateFilters = (start: Date | null, end: Date | null, timeZone: string) => ({
  ...(start
    ? { paymentDateFrom: DateTimeParser(start).tz(timeZone).startOf('day').format(DATE_FORMAT.RFC3339) }
    : {}),
  ...(end ? { paymentDateTo: DateTimeParser(end).tz(timeZone).endOf('day').format(DATE_FORMAT.RFC3339) } : {}),
});

type WalletInvoicesColumnsOptions = {
  downloadInvoice: (invoice: CcInvoice) => void;
  downloadingInvoice: string | null;
  isOffsite?: boolean;
};

type WalletIOInvoicesOptions = WalletInvoicesColumnsOptions & {
  handleUploadReceipt: (invoice: CcInvoice) => void;
};

const ChannelIcons = ({ dspLogoUrls }: { dspLogoUrls: string[] }) => {
  if (!dspLogoUrls) return <Typography>—</Typography>;
  return (
    <div className={ccStyles.channels_container}>
      {dspLogoUrls.map((logo: string) => (
        <img key={logo} src={logo} alt={logo} width={20} height={20} />
      ))}
    </div>
  );
};

export const getCCInvoicesColumns = (options: WalletInvoicesColumnsOptions) => {
  const { downloadInvoice, downloadingInvoice, isOffsite } = options;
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
      cell: info => <Chip label={String(info.getValue())} />,
    }),
    columnHelper.accessor('invoiceNumber', {
      header: 'Invoice #',
      enableSorting: false,
      cell: info => <Typography>{info.getValue() || '—'}</Typography>,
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
    columnHelper.accessor('fileName', {
      header: 'File Name',
      enableSorting: false,
      cell: info => <Typography>{info.getValue() || '—'}</Typography>,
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
            disabled={!row.original.downloadable}
            onClick={() => downloadInvoice(row.original)}
            startIcon={<DownloadIcon />}
            variant="secondary"
          />
        );
      },
    }),
  ];

  if (isOffsite) {
    cols.splice(
      1,
      0,
      columnHelper.accessor('dspLogoUrls', {
        header: 'Channels',
        enableSorting: false,
        cell: info => <ChannelIcons dspLogoUrls={info.getValue()} />,
      }),
    );
  }
  return cols;
};

export const getIOInvoicesColumns = (options: WalletIOInvoicesOptions) => {
  const { downloadInvoice, downloadingInvoice, handleUploadReceipt } = options;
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
    columnHelper.accessor('dspLogoUrls', {
      header: 'Channels',
      enableSorting: false,
      cell: info => <ChannelIcons dspLogoUrls={info.getValue()} />,
    }),
    columnHelper.accessor('invoiceNumber', {
      header: 'Invoice #',
      enableSorting: false,
      cell: info => <Typography>{info.getValue() || '—'}</Typography>,
    }),
    columnHelper.accessor('userName', {
      header: 'User',
      enableSorting: false,
      cell: info => <Typography>{info.getValue() || '—'}</Typography>,
    }),
    columnHelper.accessor('paymentDate', {
      header: 'Payment Date',
      enableSorting: true,
      cell: info => (
        <DateTime date={info.getValue() as string | undefined} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
      ),
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: info => <StatusChip label={info.getValue() || '—'} />,
    }),
    columnHelper.accessor('amount', {
      header: 'Amount',
      enableSorting: true,
      cell: info => <NumericHelper value={info.getValue()} config={{ trimTo: 2 }} showTooltip />,
    }),
    columnHelper.accessor('paid', {
      header: 'Payment Status',
      enableSorting: false,
      cell: info => (
        <Chip
          label={info.getValue() === 'PAID' ? 'Paid' : 'Pending'}
          intent={info.getValue() === 'PAID' ? 'positive' : 'warning'}
        />
      ),
    }),
    columnHelper.display({
      id: 'uploadReceipt',
      header: 'Receipt',
      enableSorting: false,
      cell: info => {
        const { receiptUrl } = info.row.original;
        if (receiptUrl) {
          return <Chip label={toTitleCase(receiptUrl)} intent="positive" />;
        }
        return (
          <Button
            onClick={() => handleUploadReceipt(info.row.original)}
            startIcon={<UploadIcon />}
            variant="secondary"
          />
        );
      },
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
            disabled={!row.original.downloadable}
            onClick={() => downloadInvoice(row.original)}
            startIcon={<DownloadIcon />}
            variant="secondary"
          />
        );
      },
    }),
  ];
  return cols;
};
