import {
  Chip,
  ColumnDef,
  createColumnHelper,
  MoreMenu,
  Typography,
  carterColors,
  type MoreMenuItem,
} from 'carter-dsl';
import { DspAccount, StatusType } from 'types';
import { getStatusChipIntent } from '@/common/status-chip.helper';
import styles from '../components/integration-channel-card/integration-channel-card.module.scss';

type TGetCardSeatsColumn = {
  hasEditAccess?: boolean;
  handleEdit: (row: DspAccount) => void;
  handleEnableDisable: (row: DspAccount) => void;
};

const isInternalSeatRow = (row: DspAccount) => /\binternal\b/i.test(String(row.seatDescription ?? '').trim());

export const getCardSeatsColumn = ({ hasEditAccess, handleEdit, handleEnableDisable }: TGetCardSeatsColumn) => {
  const columnHelper = createColumnHelper<DspAccount>();
  const columns: ColumnDef<DspAccount, any>[] = [];

  columns.push(
    columnHelper.accessor('orgName', {
      header: 'Account Name',
      enableSorting: false,
      size: 70,
      cell: info => {
        const row = info.row.original;
        const isActive = row.status === StatusType.Active;
        return (
          <div className={styles.cell_multiline}>
            <div className={styles.account_name_row}>
              <span className={`${styles.status_dot} ${isActive ? styles.active : styles.inactive}`} />
              <Typography length={20} variant="body-medium">
                {row.orgName || '--'}
              </Typography>
            </div>
            <Typography variant="label-default" color={carterColors['text-tertiary']} length={20}>
              {`Partner · ${row.channelName || '--'}`}
            </Typography>
          </div>
        );
      },
    }),

    columnHelper.accessor('adAccountId', {
      header: 'Account ID',
      enableSorting: false,
      size: 60,
      cell: info => {
        const row = info.row.original;
        return (
          <Typography length={20} variant="body-medium">
            {row.adAccountId || row.seatId || '--'}
          </Typography>
        );
      },
    }),

    columnHelper.accessor('status', {
      header: 'Status',
      enableSorting: false,
      size: 40,
      cell: info => {
        const status = info?.row?.original.status;
        return <Chip label={(status as StatusType) || '--'} intent={getStatusChipIntent(status)} size="small" />;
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
          const isActive = row.status === StatusType.Active;
          const canEdit = !!row?.seatId && String(row.seatId).trim() !== '' && !isInternalSeatRow(row);

          const items: MoreMenuItem[] = [
            ...(canEdit
              ? [
                  {
                    id: 'edit-seat',
                    label: 'Edit',
                    onClick: () => handleEdit(row),
                  },
                ]
              : []),
            {
              id: 'toggle-seat-status',
              label: isActive ? 'Disable' : 'Enable',
              variant: isActive ? 'danger' : 'brand',
              onClick: () => handleEnableDisable(row),
            },
          ];

          return (
            <div className={styles.actions_cell}>
              <MoreMenu items={items} />
            </div>
          );
        },
      }),
    );
  }

  return columns;
};
