import { createColumnHelper, ColumnDef, StatusChip, Typography, CarterSwitch, carterColors } from 'shyftlabs-dsl';
import { DspAccount, StatusType } from 'types';
import { colors } from '@/lib/material-ui/theme';
import MoreMenu from '@/components/menu/menu.component';
import TableMoreItem from '@/components/table-more-item/table-more-item.component';
import { LabelToolTip } from '@/components/tooltip';
import styles from '../styles/integrate-ad-account.module.scss';

type TGetSeatsColumn = {
  hasEditAccess?: boolean;
  handleEdit: (row: DspAccount) => void;
  handleDisable: (row: DspAccount) => void;
};

type TGetCardSeatsColumn = {
  hasEditAccess?: boolean;
  handleEnableDisable: (row: DspAccount) => void;
};

const isInternalSeatRow = (row: DspAccount) => /\binternal\b/i.test(String(row.seatDescription ?? '').trim());

export const getSeatsColumn = ({ hasEditAccess, handleEdit, handleDisable }: TGetSeatsColumn) => {
  const columnHelper = createColumnHelper<DspAccount>();
  const columns: ColumnDef<DspAccount, any>[] = [];

  columns.push(
    columnHelper.accessor('orgName', {
      header: 'Org. Name',
      enableSorting: false,
      cell: info => <Typography trimLength={30}>{info?.row?.original.orgName || '---'}</Typography>,
    }),

    // columnHelper.accessor('adAccountId', {
    //   header: 'Account ID',
    //   enableSorting: false,
    //   cell: info => <Typography trimLength={40}>{info?.row?.original.adAccountId || '---'}</Typography>,
    // }),

    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      cell: info => {
        const status = info?.row?.original.status;
        return <StatusChip label={status as StatusType} />;
      },
    }),

    columnHelper.accessor('seatId', {
      header: 'Seat ID',
      enableSorting: false,
      cell: info => <span>{info?.row?.original.seatId || '--'}</span>,
    }),

    columnHelper.accessor('seatDescription', {
      header: 'Seat Description',
      enableSorting: false,
      cell: info => <LabelToolTip label={info?.row?.original.seatDescription || '--'} trimLength={20} />,
    }),

    columnHelper.accessor('pixelId', {
      header: 'Pixel ID',
      enableSorting: false,
      cell: info => <span>{info?.row?.original.pixelId || '--'}</span>,
    }),

    columnHelper.accessor('brands', {
      header: 'Advertiser Access',
      enableSorting: false,
      cell: info => {
        const row = info.row.original;
        const firstAccess = row.brands?.[0];

        if (row.brands?.length === 0) {
          return <p>All</p>;
        }

        return (
          <TableMoreItem
            title={firstAccess?.name || 'All'}
            options={
              row.brands?.map((item: any) => ({
                label: item.name,
              })) || []
            }
          />
        );
      },
    }),
  );

  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: () => <div className={styles.settings_label}>Options</div>,
        enableSorting: false,
        meta: {
          hidden: !hasEditAccess,
        },
        size: 40,
        cell: info => {
          const row = info?.row?.original;
          const isActive = row.status === StatusType.Active;
          const canEditOrDuplicate = !!row?.seatId && String(row.seatId).trim() !== '' && !isInternalSeatRow(row);

          const options: any = [
            ...(canEditOrDuplicate
              ? [
                  {
                    label: 'Edit',
                    onClick: () => handleEdit(row),
                  },
                ]
              : []),
          ];

          if (isActive) {
            options.push({
              label: 'Disable',
              onClick: () => handleDisable(row),
              apply: (label: string) => <span style={{ color: colors.red400 }}>{label}</span>,
            });
          } else {
            options.push({
              label: 'Enable',
              onClick: () => handleDisable(row),
              apply: (label: string) => <span style={{ color: colors.blue700 }}>{label}</span>,
            });
          }

          return (
            <div className={styles.settings_label}>
              <MoreMenu options={options} />
            </div>
          );
        },
      }),
    );
  }

  return columns;
};

export const getCardSeatsColumn = ({ hasEditAccess, handleEnableDisable }: TGetCardSeatsColumn) => {
  const columnHelper = createColumnHelper<DspAccount>();
  const columns: ColumnDef<DspAccount, any>[] = [];

  columns.push(
    columnHelper.accessor('orgName', {
      header: 'Account Name',
      enableSorting: false,
      size: 70,
      cell: info => {
        const row = info.row.original;
        return (
          <div className={styles.cell_multiline}>
            <Typography trimLength={20}>{row.orgName || '--'}</Typography>
            <Typography variant="caption-regular" color={carterColors['text-400']} trimLength={20}>
              Partner · --
            </Typography>
          </div>
        );
      },
    }),

    columnHelper.accessor('seatId', {
      header: 'Seat/ Account ID',
      enableSorting: false,
      size: 60,
      cell: info => <Typography trimLength={20}>{info?.row?.original.seatId || '--'}</Typography>,
    }),
    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      size: 40,
      cell: info => {
        const status = info?.row?.original.status;
        return <StatusChip label={status as StatusType} className={styles.status_chip} />;
      },
    }),
  );

  if (hasEditAccess) {
    columns.push(
      columnHelper.display({
        id: 'actions',
        header: () => '',
        enableSorting: false,
        meta: {
          hidden: !hasEditAccess,
        },
        size: 25,
        cell: info => {
          const row = info?.row?.original;
          return (
            <div className={styles.toggle_center}>
              <CarterSwitch
                id="seat-toggle"
                size="small"
                checked={row.status === StatusType.Active}
                onChange={() => handleEnableDisable(row)}
              />
            </div>
          );
        },
      }),
    );
  }

  return columns;
};
