import { StatusType, WalletRequest } from 'types';
import {
  Button,
  ColumnDef,
  createColumnHelper,
  NumericDisplay,
  OverflowList,
  Typography,
} from 'carter-dsl';
import { convertToTitleCase, parseFileName, toTitleCase } from '@/common/helpers';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { CheckIcon, CloseIcon } from '@/lib/icons';
import RoundingHeader from '../components/rounding-header/rounding-header.component';

type TGetFundRequestColumns = {
  isArchived?: boolean;
  triggerContractDownload: (fileId: string) => void;
  handleWalletDialogDisplay: (row: WalletRequest, mode: 'approve' | 'decline' | 'decline_desc') => void;
};

export const getFundRequestColumns = ({
  isArchived,
  triggerContractDownload,
  handleWalletDialogDisplay,
}: TGetFundRequestColumns) => {
  const columnHelper = createColumnHelper<WalletRequest>();

  const columns: ColumnDef<WalletRequest, any>[] = [
    columnHelper.accessor('walletName', {
      header: 'Wallet Name',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography length={30} variant="body-medium">
          {getValue()}
        </Typography>
      ),
    }),
    columnHelper.accessor(`${isArchived ? 'processedAmount' : 'pendingBalance'}`, {
      header: () => <RoundingHeader>{isArchived ? 'Added Fund' : 'Adding Fund'}</RoundingHeader>,
      meta: { label: isArchived ? 'Added Fund' : 'Adding Fund' },
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.accessor('totalAmount', {
      header: () => <RoundingHeader>Total Wallet Fund</RoundingHeader>,
      meta: { label: 'Total Wallet Fund' },
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.accessor('currentBalance', {
      header: () => <RoundingHeader>Current Balance</RoundingHeader>,
      meta: { label: 'Current Balance' },
      enableSorting: false,
      cell: ({ getValue }) => (
        <NumericDisplay value={getValue()} fallback="--" trimTo={2} showTooltip variant="body-medium" />
      ),
    }),
    columnHelper.accessor('ioContractNumber', {
      header: 'Contract Number',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography length={30} variant="body-medium">
          {getValue() || '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('fileUrl', {
      header: 'Uploaded File',
      enableSorting: false,
      cell: info =>
        info.getValue() ? (
          <Button variant="tertiary" size="small" onClick={() => triggerContractDownload(info.getValue())}>
            {parseFileName(info.getValue())}
          </Button>
        ) : (
          <Typography variant="body-medium">--</Typography>
        ),
    }),
    columnHelper.accessor('walletType', {
      header: 'Wallet Type',
      enableSorting: false,
      cell: info => <Typography variant="body-medium">{toTitleCase(info.getValue())}</Typography>,
    }),
    columnHelper.accessor('parentCompanyName', {
      header: 'Parent Company',
      enableSorting: false,
      cell: ({ getValue }) => (
        <Typography length={30} variant="body-medium">
          {getValue() ?? '--'}
        </Typography>
      ),
    }),
    columnHelper.accessor('advertiserNames', {
      header: 'Advertisers',
      enableSorting: false,
      cell: info => (
        <OverflowList
          items={info.getValue() || []}
          getLabel={(item: string) => item}
          variant="body-medium"
          noWrap
        />
      ),
    }),
  ];

  if (isArchived) {
    columns.push(
      columnHelper.accessor('approverId', {
        header: 'Approver ID',
        enableSorting: false,
        cell: ({ getValue }) => <Typography variant="body-medium">{getValue() || '--'}</Typography>,
      }),
      columnHelper.accessor('approverName', {
        header: 'Approver Name',
        enableSorting: false,
        cell: ({ getValue }) => (
          <Typography length={30} variant="body-medium">
            {getValue() || '--'}
          </Typography>
        ),
      }),
      columnHelper.accessor('approvalTimestamp', {
        header: 'Approval | Rejection Time',
        enableSorting: false,
        cell: info =>
          info.getValue() ? (
            <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
          ) : (
            <Typography variant="body-medium">--</Typography>
          ),
      }),
      columnHelper.accessor('requesterId', {
        header: 'Requester ID',
        enableSorting: false,
        cell: ({ getValue }) => <Typography variant="body-medium">{getValue() || '--'}</Typography>,
      }),
      columnHelper.accessor('requesterName', {
        header: 'Requester Name',
        enableSorting: false,
        cell: info => (
          <Typography length={30} variant="body-medium">
            {info.getValue()}
          </Typography>
        ),
      }),
      columnHelper.display({
        id: 'approval',
        header: 'Approval Status',
        enableSorting: false,
        enableHiding: false,
        cell: info =>
          info.row.original.approvalStatus === StatusType.Denied ? (
            <Button
              variant="tertiary"
              size="small"
              color="negative"
              onClick={() => handleWalletDialogDisplay(info.row.original, 'decline_desc')}
            >
              Denied
            </Button>
          ) : (
            <Typography variant="body-medium">
              {convertToTitleCase(info.row.original.approvalStatus as string)}
            </Typography>
          ),
      }),
    );
  } else {
    columns.push(
      columnHelper.accessor('requesterName', {
        header: 'Requester Name',
        enableSorting: false,
        cell: info => (
          <Typography length={30} variant="body-medium">
            {info.getValue()}
          </Typography>
        ),
      }),
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        enableHiding: false,
        cell: info => (
          <div style={{ display: 'flex', gap: '8px' }}>
            <Button
              variant="secondary"
              size="small"
              color="negative"
              startIcon={<CloseIcon size={16} />}
              onClick={() => handleWalletDialogDisplay(info.row.original, 'decline')}
            />
            <Button
              variant="secondary"
              size="small"
              color="positive"
              startIcon={<CheckIcon size={16} />}
              onClick={() => handleWalletDialogDisplay(info.row.original, 'approve')}
            />
          </div>
        ),
      }),
    );
  }

  return columns;
};
