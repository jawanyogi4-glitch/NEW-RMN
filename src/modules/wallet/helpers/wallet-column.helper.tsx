import { StatusType, Wallet, WalletRequest, WalletType } from 'types';
import { Button, carterColors, Chip, ColumnDef, createColumnHelper, Typography } from 'shyftlabs-dsl';
import { convertToTitleCase, parseFileName, toTitleCase } from '@/common/helpers';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import NumericHelper from '@/components/numeric-helper/numeric-helper.component';
import MoreMenu from '@/components/menu/menu.component';
import { LabelToolTip, RoundingTooltip } from '@/components/tooltip';
import ROUTES from '@/common/routes';
import DateTime from '@/components/data-grid/date-time/date-time.component';
import { DATE_FORMAT } from '@/common/constants';
import { CheckIcon, CloseIcon } from '@/lib/icons';

type TGetWalletListColumns = {
  isPublisher?: boolean;
  hasEditPermission?: boolean;
  onSuspendClick?: (row: Wallet) => void;
  onManageFundClick?: (row: Wallet) => void;
  onEditWalletClick?: (row: Wallet) => void;
  enableColumnHiding?: boolean;
};

export const getWalletListColumns = (config: TGetWalletListColumns = {}) => {
  const { isPublisher, hasEditPermission, onEditWalletClick, onManageFundClick, onSuspendClick, enableColumnHiding } =
    config;
  const columnHelper = createColumnHelper<Wallet>();
  const columns: ColumnDef<Wallet, any>[] = [];
  columns.push(
    columnHelper.accessor('name', {
      header: 'Name',
      size: 120,
      minSize: 1,
      enableResizing: false,
      cell: info => (
        <LabelToolTip url={`${ROUTES.WALLET.BASE}/${info.row.original.id}`} label={info.row.original.name} />
      ),
      enableSorting: true,
      enableHiding: enableColumnHiding,
    }),
    columnHelper.accessor('id', {
      header: 'Wallet ID',
      cell: info => <Chip label={info.getValue()} disabled />,
      size: 120,
      enableSorting: true,
      enableHiding: enableColumnHiding,
    }),
  );

  if (isPublisher) {
    columns.push(
      columnHelper.accessor('type', {
        header: 'Wallet type',
        cell: info => toTitleCase(info.row.original?.type),
        size: 180,
        enableSorting: true,
        enableHiding: enableColumnHiding,
      }),
    );
  }

  columns.push(
    columnHelper.accessor('parentCompany', {
      header: 'Parent Company',
      enableSorting: false,
      enableHiding: enableColumnHiding,
      cell: ({ getValue }) => <Typography>{getValue()?.name || '--'}</Typography>,
    }),
    columnHelper.accessor('advertiserName', {
      header: 'Advertisers',
      enableSorting: false,
      enableHiding: enableColumnHiding,
      cell: info => {
        const walletType = info.row.original.type;
        if (walletType === WalletType.AdvertiserSpecific) {
          return <p>{info.row.original.advertiserName ?? ''}</p>;
        }
        if (walletType === WalletType.ParentLevel) {
          return <TableMoreItem options={info.row?.original.parentLevelAdvertisersMapping || []} dataKey="name" />;
        }
        return <p> All </p>;
      },
      size: 100,
    }),
    columnHelper.accessor('userGroupIdList', {
      header: 'Teams',
      enableSorting: false,
      enableHiding: enableColumnHiding,
      cell: info => {
        return info.row?.original.allowAllUserGroups ? (
          <p>All</p>
        ) : (
          <TableMoreItem options={info.row.original?.userGroupMapping ?? []} dataKey="name" />
        );
      },
      size: 140,
    }),
    columnHelper.accessor('totalAmount', {
      header: () => <RoundingTooltip>Total Added</RoundingTooltip>,
      cell: info => (
        <NumericHelper
          value={info.row.original.totalAmount}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      enableSorting: true,
      enableHiding: enableColumnHiding,
      size: 140,
    }),
    columnHelper.accessor('adSpent', {
      header: () => <RoundingTooltip>Total Ad Spend</RoundingTooltip>,
      cell: info => (
        <NumericHelper
          value={info.row.original.adSpent}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      enableSorting: true,
      enableHiding: enableColumnHiding,
      size: 140,
    }),
    columnHelper.accessor('currentBalance', {
      header: () => <RoundingTooltip>Available Balance</RoundingTooltip>,
      cell: info => (
        <NumericHelper
          value={info.row.original.currentBalance}
          fallback="--"
          config={{
            trimTo: 2,
          }}
          showTooltip
        />
      ),
      size: 140,
      enableSorting: true,
      enableHiding: enableColumnHiding,
    }),
    columnHelper.accessor('startDate', {
      header: 'Start Date',
      cell: ({ row }) =>
        row.original.startDate ? (
          <DateTime date={row.original.startDate} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
        ) : (
          '--'
        ),
      enableSorting: true,
      enableHiding: enableColumnHiding,
    }),
    columnHelper.accessor('endDate', {
      header: 'End Date',
      cell: ({ row }) =>
        row.original.endDate ? (
          <DateTime date={row.original.endDate} roundOff dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} hideTime />
        ) : (
          '--'
        ),
      enableSorting: true,
      enableHiding: enableColumnHiding,
    }),
  );

  if (hasEditPermission) {
    columns.push(
      columnHelper.display({
        id: 'options',
        header: 'Options',
        enableSorting: false,

        cell: ({ row }) =>
          row.original.isEditAllowed ? (
            <MoreMenu
              options={[
                {
                  label: 'Manage Fund',
                  onClick: () => onManageFundClick?.(row.original),
                },
                {
                  label: 'Edit Wallet ',
                  onClick: () => onEditWalletClick?.(row.original),
                },
                {
                  label: 'Suspend Wallet',
                  apply: label => <span style={{ color: carterColors.red }}>{label}</span>,
                  onClick: () => onSuspendClick?.(row.original),
                },
              ]}
            />
          ) : (
            <p>--</p>
          ),
      }),
    );
  }
  return columns;
};

type TGetWalletRequestColumn = {
  isArchived?: boolean;
  triggerContractDownload: (fileId: string) => void;
  handleWalletDialogDisplay: (row: WalletRequest, mode: 'approve' | 'decline' | 'decline_desc') => void;
};

export const getWalletRequestsColumn = ({
  isArchived,
  triggerContractDownload,
  handleWalletDialogDisplay,
}: TGetWalletRequestColumn) => {
  const columnHelper = createColumnHelper<WalletRequest>();

  const columns: ColumnDef<WalletRequest, any>[] = [
    columnHelper.accessor('walletName', {
      header: 'Wallet Name',
      size: 120,
      enableSorting: false,
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor(`${isArchived ? 'processedAmount' : 'pendingBalance'}`, {
      header: () => <RoundingTooltip>{isArchived ? 'Added Fund' : 'Adding Fund'}</RoundingTooltip>,
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip value={getValue()} fallback="--" />,
    }),
    columnHelper.accessor('totalAmount', {
      header: () => <RoundingTooltip>Total Wallet Fund</RoundingTooltip>,
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip value={getValue()} />,
    }),
    columnHelper.accessor('currentBalance', {
      header: () => <RoundingTooltip>Current Balance</RoundingTooltip>,
      enableSorting: false,
      cell: ({ getValue }) => <NumericHelper showTooltip value={getValue()} />,
    }),
    columnHelper.accessor('ioContractNumber', {
      header: 'Contract Number',
      size: 120,
      enableSorting: false,
      cell: ({ getValue }) => <LabelToolTip label={getValue()} />,
    }),
    columnHelper.accessor('fileUrl', {
      header: 'Uploaded File',
      size: 120,
      enableSorting: false,
      cell: info =>
        info.getValue() ? (
          <LabelToolTip
            buttonProps={{
              style: {
                color: carterColors['links-blue'],
              },
            }}
            onClick={() => triggerContractDownload(info.getValue())}
            label={parseFileName(info.getValue())}
          />
        ) : (
          <p>--</p>
        ),
    }),
    columnHelper.accessor('walletType', {
      header: 'Wallet Type',
      enableSorting: false,
      cell: info => <p>{toTitleCase(info.getValue())}</p>,
    }),
    columnHelper.accessor('parentCompanyName', {
      header: 'Parent Company',
      enableSorting: false,
      cell: ({ getValue }) => <Typography>{getValue() ?? '--'}</Typography>,
    }),
    columnHelper.accessor('advertiserNames', {
      header: 'Advertisers',
      enableSorting: false,
      minSize: 180,
      cell: info => <TableMoreItem options={info.getValue().map((label: string) => ({ label }))} />,
    }),
  ];

  if (isArchived) {
    columns.push(
      columnHelper.accessor('approverId', {
        header: 'Approver ID',
        enableSorting: false,
      }),
      columnHelper.accessor('approverName', {
        header: 'Approver Name',
        enableSorting: false,
      }),
      columnHelper.accessor('approvalTimestamp', {
        header: 'Approval | Rejection Time',
        enableSorting: false,
        cell: info =>
          info.getValue() ? (
            <DateTime hideTime date={info.getValue()} dateFormat={DATE_FORMAT.MMM_DD_YYYY_HH_MM} />
          ) : (
            '--'
          ),
      }),
      columnHelper.accessor('requesterId', {
        header: 'Requester ID',
        enableSorting: false,
      }),
      columnHelper.accessor('requesterName', {
        header: 'Requester Name',
        enableSorting: false,
        cell: info => <LabelToolTip label={info.getValue()} />,
      }),
    );
    columns.push(
      columnHelper.display({
        id: 'approval',
        header: 'Approval Status',
        cell: info => (
          <div>
            {info.row.original.approvalStatus === StatusType.Denied ? (
              <Button
                variant="text-only"
                label="Denied"
                style={{
                  fontSize: '14px',
                  padding: '0px',
                  color: carterColors['red-700'],
                }}
                onClick={() => handleWalletDialogDisplay(info.row.original, 'decline_desc')}
              />
            ) : (
              <span>{convertToTitleCase(info.row.original.approvalStatus as string)}</span>
            )}
          </div>
        ),
      }),
    );
  } else {
    columns.push(
      columnHelper.accessor('requesterName', {
        header: 'Requester Name',
        enableSorting: false,
        cell: info => <LabelToolTip label={info.getValue()} />,
      }),
    );
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: 'Actions',
        cell: info => {
          return (
            <div style={{ display: 'flex', gap: '8px' }}>
              <Button
                variant="secondary"
                icon={
                  <CloseIcon
                    //  color={ carterColors['red-500']}
                    color={carterColors['red-700']}
                    size={16}
                  />
                }
                onClick={() => handleWalletDialogDisplay(info.row.original, 'decline')}
              />
              <Button
                variant="secondary"
                icon={<CheckIcon color={carterColors['brand-700']} size={16} />}
                onClick={() => handleWalletDialogDisplay(info.row.original, 'approve')}
              />
            </div>
          );
        },
      }),
    );
  }

  return columns;
};
